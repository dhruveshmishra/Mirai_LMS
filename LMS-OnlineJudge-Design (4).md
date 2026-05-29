# Online-Judge LMS — System Design (HLD + LLD)

A LeetCode-style contest platform for an institution: admins author DSA problems, run timed contests (with classrooms), students solve in a sandboxed online judge, a live leaderboard ranks them, the session is proctored, and contest problems can later **graduate into a public practice archive**.

**Stack:** React (Vite) + Node.js/Express + PostgreSQL + Redis + S3/R2 + Judge0 (self-hosted) + BullMQ + Socket.io + Prisma.

---

# Part 1 — High Level Design (HLD)

## 1.1 Goals & scope

| Goal | What it means concretely |
|---|---|
| Run timed contests | Start/end window, problem set, scoring, registration |
| Sandboxed judging | Run untrusted student code safely, async, at scale |
| Live leaderboard | Sub-second ranking under 1000 concurrent users |
| Classrooms | Private, invite-only contests for a cohort |
| Proctoring | Detect tab-switch / fullscreen-exit / paste, log per student |
| **Problem bank + publishing** | Author once, attach to contests, later make public for practice |
| Scale | 1000 concurrent students, 200–400 submissions at contest start |
| Two roles | `ADMIN` (authoring/monitoring) and `USER` (solving) |

**Out of scope for v1:** payments, plagiarism detection, mobile native apps, multi-tenant orgs.

## 1.2 Actors (three-tier, multi-tenant)

Each **College** is an isolated tenant. The role hierarchy:

- **Super Admin (platform owner):** not tied to any college. Creates / suspends colleges, provisions college admins, authors optional **global** problems usable by all colleges, sees cross-tenant analytics. Bypasses tenant scoping.
- **Admin (college admin):** scoped to exactly **one** college. Problem CRUD + test-case upload, contest CRUD, attach problems to contests, set problem visibility (publish to practice), create classrooms, live-monitor contests, review proctor logs and analytics — **all restricted to their own college's data**. Can read global problems but cannot see any other college's content.
- **User (student):** belongs to one college. Sign up / login, join classroom by code, register for and solve that college's contests, practice on the college's published + global problems, see own submissions and leaderboard.

**Tenant isolation is the central invariant:** every admin/student data access is filtered by `collegeId`. This is enforced in a middleware-level scope (see §2.7), not left to individual queries — a single missing filter would leak one college's data to another. Super Admin is the only role that bypasses the scope.

## 1.3 High-level architecture

```mermaid
flowchart TB
    subgraph Client["Browser (React + Vite)"]
        UI["Contest UI / Monaco Editor"]
        PROC["Proctor agent (visibility, fullscreen, paste)"]
        WS["Socket.io client"]
    end

    LB["Nginx / Load Balancer (TLS)"]

    subgraph App["API tier (stateless, N instances)"]
        API["Node/Express REST API"]
        SOCK["Socket.io server"]
    end

    subgraph Async["Judge tier (autoscaled workers)"]
        Q["BullMQ queue"]
        W["Judge workers (N)"]
        J0["Judge0 (Isolate sandbox)"]
    end

    subgraph Data["Stateful services"]
        PG[("PostgreSQL\nprimary + read replica")]
        RDS[("Redis\nleaderboard / queue / sessions / pub-sub")]
        S3[("S3 / Cloudflare R2\ntest cases, code, snapshots")]
    end

    UI --> LB --> API
    WS <-->|websocket| SOCK
    PROC --> API
    API --> PG
    API --> RDS
    API --> S3
    API -->|enqueue| Q
    Q --> W
    W --> J0
    W --> S3
    W --> PG
    W -->|update score| RDS
    W -->|publish verdict| RDS
    RDS -->|adapter fan-out| SOCK
    SOCK -->|verdict / leaderboard| WS
```

Key separation principles:

1. **API tier is stateless.** Any instance can serve any request; sessions/state live in Redis and Postgres. This is what lets you put N instances behind the load balancer.
2. **Judge runs out-of-process.** Student code never executes inside the API or worker process — it goes into Judge0's Isolate sandbox. A `while(true)` from a student can never take down your API.
3. **Submissions are async.** API returns `202 Accepted` instantly; the verdict arrives later over WebSocket. No HTTP request ever blocks on code execution.
4. **Redis is the real-time spine.** Leaderboard (sorted sets), the BullMQ queue, session/refresh-token store, rate-limit counters, and the Socket.io fan-out adapter all live here.

## 1.4 Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite, Monaco Editor | Fast dev, VS-Code-grade editor |
| Realtime | Socket.io (+ Redis adapter) | Verdicts & leaderboard push, multi-instance fan-out |
| API | Node.js + Express + Prisma | Familiar, fast to build, typed DB access |
| Primary DB | PostgreSQL | Relational data, ACID for scoring transactions |
| Cache/RT | Redis | Sorted-set leaderboard, queue, sessions, rate limit |
| Queue | BullMQ (on Redis) | Reliable async judging with retries |
| Judge | Judge0 (self-hosted, Docker) | Isolate sandbox, multi-language, industry standard |
| Object store | S3 / Cloudflare R2 | Test cases, submitted code, webcam snapshots |
| Edge | Nginx + Cloudflare | TLS termination, CDN, rate limiting |

## 1.5 Core domain model (with the new problem-bank feature)

```mermaid
erDiagram
    COLLEGE ||--o{ USER : "belongs to"
    COLLEGE ||--o{ CLASSROOM : owns
    COLLEGE ||--o{ CONTEST : owns
    COLLEGE ||--o{ PROBLEM : "owns (null = global)"

    USER ||--o{ SUBMISSION : makes
    USER ||--o{ CLASSROOM_MEMBER : joins
    USER ||--o{ CONTEST_REGISTRATION : registers
    USER ||--o{ PROCTOR_EVENT : triggers

    CLASSROOM ||--o{ CLASSROOM_MEMBER : has
    CLASSROOM ||--o{ CONTEST : scopes

    PROBLEM ||--o{ TESTCASE : has
    PROBLEM ||--o{ CONTEST_PROBLEM : "attached via"
    PROBLEM ||--o{ SUBMISSION : "solved in"

    CONTEST ||--o{ CONTEST_PROBLEM : includes
    CONTEST ||--o{ CONTEST_REGISTRATION : has
    CONTEST ||--o{ SUBMISSION : receives
    CONTEST ||--o{ LEADERBOARD_SNAPSHOT : records

    CONTEST_PROBLEM }o--|| PROBLEM : references
    SUBMISSION }o--|| PROBLEM : targets
    SUBMISSION }o--o| CONTEST : "within (nullable)"
```

**Tenancy:** `COLLEGE` is the tenant root. `USER`, `CLASSROOM`, and `CONTEST` always belong to a college. `PROBLEM.collegeId` is **nullable** — a college-scoped problem when set, or a **global** problem (Super-Admin-authored, usable by every college) when null. Super Admin has `collegeId = null` and is exempt from tenant scoping.

The crucial design decision for your problem-bank feature: **`Problem` is a first-class entity independent of any contest.** A problem lives in the bank, gets *attached* to a contest through `CONTEST_PROBLEM`, and carries its own `visibility` state that controls whether it is publicly solvable. A `SUBMISSION` always targets a `PROBLEM`, and *optionally* belongs to a `CONTEST` (null = practice submission). This single nullable FK cleanly separates "rated contest attempt" from "practice solve."

## 1.6 Problem visibility — the LeetCode "graduate to practice" feature

A problem moves through a small state machine. The admin controls transitions.

```mermaid
stateDiagram-v2
    [*] --> DRAFT: admin creates problem
    DRAFT --> READY: test cases uploaded & validated
    READY --> CONTEST_ONLY: attached to a contest
    CONTEST_ONLY --> CONTEST_ONLY: contest runs
    CONTEST_ONLY --> PUBLIC: admin publishes after contest
    READY --> PUBLIC: admin publishes directly (pure practice problem)
    PUBLIC --> ARCHIVED: admin hides
    ARCHIVED --> PUBLIC: admin restores
```

| State | Who can see / solve | Counts on leaderboard |
|---|---|---|
| `DRAFT` | Admin only (no testcases yet) | — |
| `READY` | Admin only (testcases validated, not exposed) | — |
| `CONTEST_ONLY` | Only registered users of the attached contest, only during its window | Yes (contest submissions) |
| `PUBLIC` | Everyone, anytime, in the Practice section | No (practice submissions are unrated) |
| `ARCHIVED` | Admin only | No |

Rules enforced server-side:

- A problem can be `PUBLIC` **and** be attached to a future contest at the same time. To prevent leaking, the access check is: *if the problem is part of a live contest the user is registered for, serve it in contest context; otherwise serve only if `PUBLIC`.* During a live contest, a `CONTEST_ONLY` problem is never readable by non-registrants, and a problem that is also `PUBLIC` should be temporarily withheld from practice if it's in an ongoing contest (a `lockedUntil` timestamp = contest end handles this — see LLD §2.1).
- Publishing is an explicit admin action (`POST /admin/problems/:id/publish`), optionally auto-scheduled to fire at contest end.
- Editorials/solutions become visible only once a problem is `PUBLIC`.

## 1.7 Key runtime flows

### 1.7.1 Submission → verdict (the core loop)

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant A as API
    participant DB as PostgreSQL
    participant Q as BullMQ (Redis)
    participant W as Judge Worker
    participant J as Judge0
    participant R as Redis (leaderboard + pubsub)
    participant WS as Socket.io

    S->>A: POST /submissions {code, lang, problemId, contestId?}
    A->>A: verify JWT, contest window, rate limit
    A->>DB: insert submission (status=PENDING)
    A->>Q: enqueue judge job {submissionId}
    A-->>S: 202 Accepted {submissionId, status:PENDING}
    Note over S,WS: browser already subscribed to its submission channel
    W->>Q: pick job
    W->>DB: load submission + problem
    W->>S3: download test cases
    loop each test case
        W->>J: run(code, lang, stdin, limits)
        J-->>W: stdout, time, memory, status
    end
    W->>DB: update submission (verdict, time, memory)
    alt verdict == AC and contestId present
        W->>R: ZADD leaderboard score (atomic)
    end
    W->>R: publish verdict event
    R->>WS: fan-out
    WS-->>S: verdict + updated rank
```

### 1.7.2 Contest lifecycle

`Admin authors problems → creates contest → attaches problems (sets per-problem points/order) → assigns to classroom(s) or marks public → students register → contest opens at start_time → students submit → live leaderboard → contest closes → admin publishes selected problems to practice → final leaderboard snapshot frozen.`

### 1.7.3 Proctoring

The browser proctor agent batches client events (tab blur, fullscreen exit, paste attempt, copy attempt, devtools open) and POSTs them to the API, which writes `PROCTOR_EVENT` rows keyed by `(userId, contestId)`. Admin reviews a per-student timeline and aggregate flag counts. (Detection is best-effort browser-level; treat as advisory, not cryptographic proof.)

## 1.8 Scalability strategy

The three things that break at 1000 students, and the design answer to each:

1. **Synchronous judging** → BullMQ + 15–20 stateless workers; spot/preemptible VMs; jobs retry on worker death.
2. **DB hammered by leaderboard reads** → leaderboard served entirely from Redis sorted sets; Postgres only stores periodic snapshots.
3. **WebSockets on one node** → Socket.io Redis adapter so a verdict/leaderboard broadcast reaches clients on every API instance.

Capacity sketch for 1000 concurrent (from your earlier sizing): 2–3 API instances, 15–20 judge workers (autoscale), Postgres primary + read replica, managed/self-hosted Redis, Judge0 on its own pool.

## 1.9 Non-functional requirements

| Concern | Approach |
|---|---|
| Security | JWT access + rotating refresh tokens, RBAC, sandboxed judge, no code in app process |
| Reliability | Queue retries (3x), health-check endpoint per service, DB backups |
| Rate limiting | Max 5 submissions/min/user during contest (Redis counter) |
| Secrets | `.env` (gitignored) + `.env.example` committed; never hardcode |
| Observability | Structured logs, per-service `/health`, submission-stuck alerts |
| Consistency | Scoring done in a Postgres transaction; leaderboard update idempotent per (user,problem) |

---

# Part 2 — Low Level Design (LLD)

## 2.1 Database schema (Prisma)

```prisma
// schema.prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { SUPER_ADMIN ADMIN USER }

enum CollegeStatus { ACTIVE SUSPENDED }

enum Difficulty { EASY MEDIUM HARD }

enum ProblemVisibility { DRAFT READY CONTEST_ONLY PUBLIC ARCHIVED }

enum SubmissionContext { CONTEST PRACTICE }

enum Verdict { PENDING JUDGING AC WA TLE MLE RE CE SE } // SE = system/internal error

enum ScoringMode { ICPC POINTS } // ICPC = solve + time penalty; POINTS = per-problem points

enum ProctorEventType { TAB_BLUR FULLSCREEN_EXIT COPY PASTE DEVTOOLS WINDOW_RESIZE }

model College {
  id        String        @id @default(cuid())
  name      String
  slug      String        @unique  // also used as the student signup code
  status    CollegeStatus @default(ACTIVE)
  createdAt DateTime      @default(now())

  users      User[]
  classrooms Classroom[]
  contests   Contest[]
  problems   Problem[]
}

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  passwordHash  String
  name          String
  role          Role     @default(USER)
  collegeId     String?  // NULL only for SUPER_ADMIN; required for ADMIN and USER
  createdAt     DateTime @default(now())

  college           College? @relation(fields: [collegeId], references: [id])
  submissions       Submission[]
  classroomMembers  ClassroomMember[]
  registrations     ContestRegistration[]
  proctorEvents     ProctorEvent[]

  @@index([collegeId])
}

model Classroom {
  id          String   @id @default(cuid())
  collegeId   String   // tenant owner
  name        String
  inviteCode  String   @unique
  createdById String
  createdAt   DateTime @default(now())

  college   College @relation(fields: [collegeId], references: [id], onDelete: Cascade)
  members   ClassroomMember[]
  contests  Contest[]

  @@index([collegeId])
}

model ClassroomMember {
  classroomId String
  userId      String
  joinedAt    DateTime @default(now())

  classroom Classroom @relation(fields: [classroomId], references: [id], onDelete: Cascade)
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([classroomId, userId])
}

model Problem {
  id           String            @id @default(cuid())
  collegeId    String?           // NULL = global problem (Super Admin), usable by all colleges
  title        String
  slug         String            @unique
  statementMd  String            // markdown problem statement
  difficulty   Difficulty
  tags         String[]
  visibility   ProblemVisibility @default(DRAFT)
  // Time/memory limits applied in the sandbox
  cpuTimeLimit Int               @default(2)       // seconds
  memoryLimit  Int               @default(256000)  // KB
  editorialMd  String?           // shown only when PUBLIC
  // If this PUBLIC problem is currently inside a live contest, hide from
  // practice until this time (= contest end). Null when free to practice.
  lockedUntil  DateTime?
  publishedAt  DateTime?
  createdById  String
  createdAt    DateTime          @default(now())

  college         College?  @relation(fields: [collegeId], references: [id])
  testcases       Testcase[]
  contestProblems ContestProblem[]
  submissions     Submission[]

  @@index([collegeId])
}

model Testcase {
  id         String  @id @default(cuid())
  problemId  String
  // Files live in object storage; DB stores only keys, never the blobs.
  inputKey   String  // s3 key, e.g. problems/<id>/tc/01.in
  outputKey  String  // s3 key, e.g. problems/<id>/tc/01.out
  isSample   Boolean @default(false) // sample cases shown to students
  ordering   Int

  problem Problem @relation(fields: [problemId], references: [id], onDelete: Cascade)

  @@index([problemId])
}

model Contest {
  id           String      @id @default(cuid())
  collegeId    String      // tenant owner
  title        String
  description  String?
  startTime    DateTime
  endTime      DateTime
  scoringMode  ScoringMode @default(ICPC)
  isPublic     Boolean     @default(false) // open to all students of THIS college vs classroom-scoped
  classroomId  String?     // null when public within the college
  createdById  String
  createdAt    DateTime    @default(now())

  college         College              @relation(fields: [collegeId], references: [id], onDelete: Cascade)
  classroom       Classroom?           @relation(fields: [classroomId], references: [id])
  contestProblems ContestProblem[]
  registrations   ContestRegistration[]
  submissions     Submission[]
  snapshots       LeaderboardSnapshot[]

  @@index([collegeId])
  @@index([startTime, endTime])
}

// Join table: which problems are in a contest, in what order, worth what.
model ContestProblem {
  contestId String
  problemId String
  label     String // "A", "B", "C" ...
  points    Int    @default(100) // used in POINTS mode
  ordering  Int

  contest Contest @relation(fields: [contestId], references: [id], onDelete: Cascade)
  problem Problem @relation(fields: [problemId], references: [id], onDelete: Restrict)

  @@id([contestId, problemId])
  @@index([contestId])
}

model ContestRegistration {
  contestId    String
  userId       String
  registeredAt DateTime @default(now())

  contest Contest @relation(fields: [contestId], references: [id], onDelete: Cascade)
  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([contestId, userId])
}

model Submission {
  id          String            @id @default(cuid())
  userId      String
  problemId   String
  contestId   String?           // NULL => practice submission (unrated)
  context     SubmissionContext
  language    String            // "cpp" | "java" | "python" ...
  judge0LangId Int
  codeKey     String            // s3 key for the source file
  verdict     Verdict           @default(PENDING)
  runtimeMs   Int?
  memoryKb    Int?
  passedCount Int?              // test cases passed
  totalCount  Int?
  createdAt   DateTime          @default(now())
  judgedAt    DateTime?

  user    User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  problem Problem  @relation(fields: [problemId], references: [id], onDelete: Restrict)
  contest Contest? @relation(fields: [contestId], references: [id], onDelete: SetNull)

  @@index([contestId, userId])
  @@index([problemId])
  @@index([userId, createdAt])
}

model LeaderboardSnapshot {
  id         String   @id @default(cuid())
  contestId  String
  takenAt    DateTime @default(now())
  // Frozen JSON ranking: [{userId, rank, solved, penalty, points}]
  ranking    Json

  contest Contest @relation(fields: [contestId], references: [id], onDelete: Cascade)

  @@index([contestId, takenAt])
}

model ProctorEvent {
  id        String           @id @default(cuid())
  contestId String
  userId    String
  type      ProctorEventType
  meta      Json?            // e.g. {durationMs, fromTab}
  createdAt DateTime         @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([contestId, userId])
}
```

Notes that matter:

- **`College` is the tenant root.** `Classroom`/`Contest` carry a required `collegeId`; `User.collegeId` is null only for Super Admin; `Problem.collegeId` null = global. Every admin/student query is filtered by college (see §2.7).
- **`Submission.contestId` nullable + `context`** is the whole practice-vs-contest split. Practice solves never touch the leaderboard.
- **`ContestProblem.points` / `label`** support both ICPC and points scoring without schema changes.
- **`onDelete: Restrict` on Problem in ContestProblem/Submission** prevents deleting a problem that has history — archive it instead.
- **`Problem.lockedUntil`** is the guard that stops a public problem from leaking its answer in the practice section while it's live in a contest.

## 2.2 REST API contracts

Conventions: JSON, `Authorization: Bearer <accessToken>`, errors as `{ error: { code, message } }`. `/super/*` routes require `role=SUPER_ADMIN`; `/admin/*` routes require `role∈{ADMIN,SUPER_ADMIN}` **and are auto-scoped to the caller's `collegeId`** (Super Admin may pass `?collegeId=` to act on a specific tenant).

### Super Admin (platform / tenant management)
```
POST  /super/colleges            {name, slug}                 -> {college}
GET   /super/colleges                                          -> {colleges[]}
PATCH /super/colleges/:id        {name?, status?}             -> {college}   // suspend/activate
POST  /super/colleges/:id/admins {email, name, password}      -> {adminUser} // provision a college admin
GET   /super/analytics                                         -> cross-tenant stats
POST  /super/problems            {...}    // author a GLOBAL problem (collegeId=null), same lifecycle as /admin/problems
```

### Auth
```
POST /auth/signup        {email,name,password,collegeCode}   -> {user, accessToken}  // collegeCode = College.slug; binds student to that college
POST /auth/login         {email,password}                    -> {user, accessToken}  (+refresh cookie)
POST /auth/refresh       (refresh cookie)                    -> {accessToken}
POST /auth/logout                                             -> 204
GET  /auth/me                                                 -> {user, college}
```

### Problems (admin authoring + bank — auto-scoped to caller's college; global problems visible read-only)
```
POST   /admin/problems                {title,statementMd,difficulty,tags,limits}  -> {problem(DRAFT, collegeId=caller)}
GET    /admin/problems?status=&tag=&q=&includeGlobal=true                         -> {problems[]}
PATCH  /admin/problems/:id            {partial fields}                            -> {problem}
POST   /admin/problems/:id/testcases  multipart ZIP OR {cases:[{input,output,isSample}]} -> {count}
POST   /admin/problems/:id/validate                                               -> {visibility:READY}
POST   /admin/problems/:id/publish    {scheduleAt?}    // READY/CONTEST_ONLY -> PUBLIC
POST   /admin/problems/:id/archive                                                -> {visibility:ARCHIVED}
```

### Contests + attaching problems (the feature — all scoped to caller's college)
```
POST   /admin/contests                {title,startTime,endTime,scoringMode,isPublic,classroomId?} -> {contest}
POST   /admin/contests/:id/problems   {problemId,label,points,ordering}   -> {contestProblem}   // attach own or global problem
DELETE /admin/contests/:id/problems/:problemId                            -> 204                // detach
GET    /admin/contests/:id/problems                                       -> {contestProblems[]}
POST   /admin/contests/:id/publish-problems  {problemIds[], scheduleAt?}  // bulk-graduate to PUBLIC after contest
GET    /admin/contests/:id/monitor                                        -> {activeUsers, solveCounts, flagCounts}
```

### Student-facing
```
GET  /contests                              -> contests visible to me (public + my classrooms)
POST /contests/:id/register                 -> 201
GET  /contests/:id                          -> {contest, problems[label,title,difficulty]}  (gated by window+registration)
GET  /contests/:id/problems/:problemId      -> full statement (only if registered & live, or PUBLIC)
GET  /problems?tag=&difficulty=&q=          -> PUBLIC practice problems (excludes lockedUntil>now)
GET  /problems/:slug                        -> public problem (practice)
POST /submissions  {problemId,contestId?,language,code}  -> 202 {submissionId,status:PENDING}
GET  /submissions/:id                       -> {submission}  (poll fallback if WS drops)
GET  /submissions?problemId=&contestId=     -> my submissions
GET  /contests/:id/leaderboard?top=100      -> {ranking[]}   (served from Redis)
POST /contests/:id/proctor-events  {events:[{type,meta,clientTs}]} -> 204
```

The access-gate logic for `GET /contests/:id/problems/:problemId` (pseudocode):
```
problem = load(problemId)
inLiveContest = contest.isLive() && registered(user, contest) && attached(problem, contest)
if (inLiveContest) return problem            // contest context
if (problem.visibility == PUBLIC && (!problem.lockedUntil || problem.lockedUntil < now))
    return problem                           // practice context
return 403
```

## 2.3 WebSocket events (Socket.io)

Rooms: each client joins `user:<userId>` (private verdicts) and `contest:<contestId>` (leaderboard). Redis adapter fans out across API instances.

```
// server -> client
submission:update   { submissionId, verdict, runtimeMs, memoryKb, passedCount, totalCount }
leaderboard:update  { contestId, top: [{rank,userId,name,solved,penalty,points}] }
contest:tick        { contestId, remainingMs }
proctor:warning     { type }                  // optional live nudge to student

// client -> server
join:contest        { contestId }             // server verifies registration before joining room
```

## 2.4 Service / folder structure

```
/server
  /src
    /config        env, prisma client, redis client, s3 client, judge0 client
    /middleware    auth (jwt), rbac, rateLimit, errorHandler, validate(zod)
    /modules
      /auth        controller, service, routes
      /users
      /problems    authoring, visibility state machine, testcase upload
      /contests    crud, attach/detach problems, publish-after-contest
      /submissions controller (enqueue), service
      /leaderboard redis sorted-set service
      /classrooms
      /proctor
      /admin       monitoring/analytics
    /queue         bullmq queues + producers
    /realtime      socket.io server + redis adapter + room auth
    app.ts  server.ts
/worker            // separate process, scales independently
  /src
    judgeWorker.ts        // bullmq Worker consuming "judge" queue
    judge0Client.ts
    testcaseFetcher.ts    // S3
    scoring.ts            // ICPC / POINTS computation
/prisma  schema.prisma  migrations/
/client  (React + Vite app)
```

## 2.5 Judge worker — internal design

```ts
// worker/src/judgeWorker.ts  (pseudocode)
new Worker('judge', async (job) => {
  const { submissionId } = job.data;
  const sub = await prisma.submission.findUnique({ where:{id:submissionId}, include:{problem:true} });
  await prisma.submission.update({ where:{id:submissionId}, data:{ verdict:'JUDGING' }});
  publish(`user:${sub.userId}`, 'submission:update', { submissionId, verdict:'JUDGING' });

  const code = await s3.get(sub.codeKey);
  const cases = await prisma.testcase.findMany({ where:{problemId:sub.problemId}, orderBy:{ordering:'asc'} });

  let passed = 0; let maxTime = 0; let maxMem = 0; let verdict = 'AC';
  for (const tc of cases) {
    const input = await s3.get(tc.inputKey);
    const expected = (await s3.get(tc.outputKey)).trim();
    const r = await judge0.run({
      source_code: code, language_id: sub.judge0LangId, stdin: input,
      cpu_time_limit: sub.problem.cpuTimeLimit, memory_limit: sub.problem.memoryLimit,
    });
    maxTime = Math.max(maxTime, r.time*1000); maxMem = Math.max(maxMem, r.memory);
    if (r.status === 'CE') { verdict='CE'; break; }
    if (r.status === 'TLE'){ verdict='TLE'; break; }
    if (r.status === 'MLE'){ verdict='MLE'; break; }
    if (r.status === 'RE') { verdict='RE'; break; }
    if (r.stdout.trim() !== expected) { verdict='WA'; break; }
    passed++;
  }

  await prisma.$transaction(async (tx) => {
    await tx.submission.update({ where:{id:submissionId}, data:{
      verdict, runtimeMs:Math.round(maxTime), memoryKb:maxMem,
      passedCount:passed, totalCount:cases.length, judgedAt:new Date() }});
    if (verdict==='AC' && sub.contestId) {
      await updateLeaderboard(tx, sub); // see §2.6
    }
  });

  publish(`user:${sub.userId}`, 'submission:update', { submissionId, verdict, runtimeMs:maxTime, memoryKb:maxMem, passedCount:passed, totalCount:cases.length });
  if (verdict==='AC' && sub.contestId) publishLeaderboard(sub.contestId);
}, { connection: redis, concurrency: 5 });
```

Queue config: `attempts: 3`, exponential backoff, `removeOnComplete: 1000`, a watchdog that flips any submission stuck in `PENDING/JUDGING` past N minutes to `SE` so students never hang forever. `SE` verdicts are auto-requeued once.

## 2.6 Leaderboard — Redis design

One sorted set per contest. Score is engineered so Redis's natural ascending order = correct ranking.

```
KEY  lb:<contestId>                     ZSET  member=userId  score=encodedScore
KEY  lb:<contestId>:solved:<userId>     SET   of problemIds solved (dedupe + count)
KEY  lb:<contestId>:firstAC:<userId>:<problemId>  STRING (epoch ms of first AC) — penalty calc
```

**ICPC encoding:** rank by *most problems solved*, then *least penalty*. Pack into one float:
`score = solvedCount * 1e9 - penaltyMinutes`. Higher = better, so read with `ZREVRANGE`. Penalty = (minutes from contest start to first AC) + 20×(wrong attempts before AC).

**POINTS encoding:** `score = totalPoints * 1e9 - timeOfLastScoringSubmissionMinutes`.

Update on AC (idempotent — only the *first* AC per problem scores):
```ts
async function updateLeaderboard(tx, sub) {
  const added = await redis.sadd(`lb:${sub.contestId}:solved:${sub.userId}`, sub.problemId);
  if (added === 0) return; // already solved, no double count
  // record first-AC time, compute penalty from prior wrong attempts (counted in Redis on each WA)
  const score = await computeEncodedScore(sub.contestId, sub.userId);
  await redis.zadd(`lb:${sub.contestId}`, score, sub.userId);
}
```

Reads: `ZREVRANGE lb:<contestId> 0 99 WITHSCORES` → decode → resolve names (cache user names in Redis hash to avoid Postgres). Persist a `LeaderboardSnapshot` every 60s and one final snapshot at contest end (the frozen official result).

## 2.7 Auth design + tenant scoping

- **Access token:** JWT, 15 min, `{ sub:userId, role, collegeId }`, signed `HS256`, sent in `Authorization` header. Embedding `collegeId` in the token lets the scope middleware run without a DB hit.
- **Refresh token:** opaque random, 7 days, stored hashed in Redis (`refresh:<userId>:<jti>`), delivered as `httpOnly Secure SameSite=Strict` cookie; rotated on every `/auth/refresh` (old jti revoked) to limit replay.
- **RBAC middleware:** `requireAuth` verifies JWT → `requireRole('SUPER_ADMIN' | 'ADMIN' | ...)` gates routes. `SUPER_ADMIN` satisfies any `ADMIN` check.
- **Tenant-scope middleware (`withTenant`)** — the multi-tenant safety net. Runs after auth on every `/admin/*` and student route:
  - If `role === SUPER_ADMIN`: no scoping (may target a college via `?collegeId=`).
  - Else: set `req.collegeId = token.collegeId`. **Every service query must include `where: { collegeId: req.collegeId }`** (for global problems: `where: { OR: [{collegeId: req.collegeId}, {collegeId: null}] }`). On any `:id` fetch, after loading the row, assert `row.collegeId === req.collegeId` (or null-global for problems) before acting — otherwise `404` (not `403`, to avoid leaking existence across tenants).
  - Centralize this: a `tenantScopedPrisma(collegeId)` helper or Prisma extension that injects the filter, so no individual query can forget it.
- **Signup binding:** `POST /auth/signup` requires `collegeCode` (= `College.slug`); the new `USER` is bound to that college. `ADMIN` accounts are created only by Super Admin via `/super/colleges/:id/admins`. The first `SUPER_ADMIN` is created by a one-off seed script, never via a public route.
- **Rate limit:** Redis fixed-window counter `rl:sub:<userId>` → reject >5/min on `POST /submissions` during a contest.

> **Why this matters most:** in multi-tenant systems the dominant security bug is a forgotten `collegeId` filter that returns another college's rows. Enforcing the filter in one shared layer (extension/helper) — rather than trusting every query author to remember — is the design that prevents it.

## 2.8 Proctoring design

Client agent attaches listeners and **debounces** them into batches:

```js
document.addEventListener('visibilitychange', () => document.hidden && flag('TAB_BLUR'));
window.addEventListener('blur',  () => flag('WINDOW_RESIZE'));
document.addEventListener('copy',  e => { e.preventDefault(); flag('COPY'); });
document.addEventListener('paste', e => { e.preventDefault(); flag('PASTE'); }); // also block Monaco paste
// fullscreen: request on contest start; if exited -> flag('FULLSCREEN_EXIT') + re-prompt
// flush queue every 5s -> POST /contests/:id/proctor-events
```

Server appends `ProctorEvent` rows. Admin monitor view aggregates `flagCounts` per student and renders a timeline. Treat as advisory signals for human review, not automated disqualification.

## 2.9 The new feature end-to-end (concrete walkthrough)

1. **Author:** `POST /admin/problems` → problem in `DRAFT`. Upload cases → `POST .../testcases` → `POST .../validate` → `READY`.
2. **Attach to contest:** `POST /admin/contests/:id/problems { problemId, label:"A", points:100, ordering:1 }`. The contest service flips the problem to `CONTEST_ONLY` if it isn't already `PUBLIC`, and sets `lockedUntil = contest.endTime` so it can't leak into practice while live.
3. **During contest:** only registered users, only within the window, can `GET` the statement and submit with `contestId` set (`context=CONTEST`). Submissions are rated; leaderboard updates.
4. **After contest:** `POST /admin/contests/:id/publish-problems { problemIds:[...], scheduleAt? }` → those problems go `PUBLIC`, `publishedAt` set, `lockedUntil` cleared, editorial revealed. They now appear in `GET /problems` (practice).
5. **Practice:** anyone solves them anytime; submissions carry `contestId=null`, `context=PRACTICE`, and never affect any leaderboard.

This gives you exactly the LeetCode behavior: contest-exclusive while live, then graduated into a permanent public archive at the admin's discretion (manual or auto-scheduled at contest end).

## 2.10 Build order (so dependencies are never violated)

`Colleges + roles + tenant scoping → Auth + RBAC (super/admin/student, signup binding) → Problem bank + testcase upload → Judge0 worker (harden first) → Contest CRUD + attach problems → Submission flow (contest + practice) → Leaderboard (Redis) → Publish-to-practice → Proctoring → Admin & super-admin monitoring/analytics.`

Tenancy first (it touches every later query), judge early, proctoring last. Do a full dry-run as **two colleges in parallel** — confirm College A's admin cannot see College B's problems/contests/students — before the first real contest, then the single-college flow (create contest → solve → verify WS verdict → verify leaderboard → trip a proctor flag → publish problem → solve in practice).
