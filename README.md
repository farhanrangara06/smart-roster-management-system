# Smart Roster Management System

> High-reliability operational scheduling and constraint-validation system built for high-stakes D2C customer operations teams. Developed for the DataStraw Tech Internship Assessment.

---

## 🚀 Live Application & Deployment Links
- **Live Production URL**: [https://smart-roster-management-system-rouge.vercel.app](https://smart-roster-management-system-rouge.vercel.app)
- **GitHub Repository**: [https://github.com/farhanrangara06/smart-roster-management-system](https://github.com/farhanrangara06/smart-roster-management-system)
- **Frontend Stack**: React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons
- **Backend Stack**: Node.js, Express, TypeScript, Zod, Serverless Functions
- **Database**: Supabase PostgreSQL (Managed Relational 3NF with Row-Level Security)
- **Engine**: Custom Multi-Pass Constraint Satisfaction (CSP) Heuristic Engine with Incremental Revalidation and Automated Backup Recommendation

---

## 🌟 Key Capabilities

### 1. Heterogeneous Staffing & Decoupled Operating Rules
- **Realistic 80/20 Brand Topology**: Models 15 D2C brands across 4 operational pods and 32 employees.
  - **~80% Single-Resource Dedicated Brands**: Sole employee covers all brand processes (e.g., Sneha Rao on Aura Skincare).
  - **~20% Multi-Resource Brands**: Multi-headcount staffing (e.g., Zenith High-Tech with dedicated CS, ACC, NDR staff; Pulse 24/7 with shared continuous coverage).
- **Decoupled Operating Calendars**:
  - `CONTINUOUS_365`: 365-day nonstop coverage including weekends and public holidays.
  - `EXCLUDE_PUBLIC_HOLIDAYS`: Operates Saturdays and Sundays, closed on public holidays.
  - `BUSINESS_DAYS_ONLY`: Closed on Sundays and public holidays.

### 2. Five Specialized Roster Views
1. **Company-Wide View**: Complete 32-employee monthly matrix grouped by pods with status indicators and search/filter.
2. **Pod-Wise View**: Filtered team view for Pod Leads displaying pod capacity, on-duty headcount, and active leaves.
3. **Brand-Wise View**: Direct view of required vs. scheduled headcount, immediately flagging single-resource zero-coverage vulnerabilities.
4. **Process-Wise View**: Cross-brand audit by domain (Customer Support, Abandoned Cart Conversions, NDR, Retention).
5. **Employee-Wise View**: Personal monthly agenda with breakdown of working shifts, weekly offs, approved leaves, and comp-offs.

### 3. Conflict Detection & Real-Time Impact Validation
- Detects **Hard Constraints (Critical)**:
  - `GAP_ZERO_COVERAGE`: Operating day with 0 scheduled employees.
  - `GAP_UNDER_STAFFED`: Fewer employees scheduled than required daily headcount.
  - `EMP_DOUBLE_BOOKED`: Employee assigned to multiple conflicting shifts on the same date.
  - `LEAVE_OVERRIDE_CONFLICT`: Employee scheduled to work on an approved leave/comp-off day.
- Detects **Soft Constraints (Labor Warnings)**:
  - `MAX_CONSECUTIVE_DAYS`: Flags fatigue warnings when an employee works $> 6$ consecutive days.
- **Incremental Revalidation**: Any manual cell edit instantly revalidates the entire roster and updates conflict counts in real-time.

### 4. Automated Backup Recommendation & Change Handling
- When a single-resource employee becomes unavailable (e.g., Sneha Rao taking approved leave on Nov 18–19 for Aura Skin), the engine:
  1. Identifies the zero-coverage deficit.
  2. Evaluates cross-trained floating backups within the same pod (e.g., Vikram Patel).
  3. Provides a 1-click **"Apply Backup"** action that assigns the substitute and clears the gap.

---

## 🧠 Section 8: Tell Us How You Think

### 1. How did you model employees, brands, processes, pods, and their relationships?
We designed a normalized relational data model (3NF) that decouples employees from brands through join entities:
- `pods` group employees under a designated `lead_employee_id`.
- `brand_processes` pairs a `brand` with a `process` and attaches an independent `operating_calendar` and `required_headcount_per_day`.
- `employee_assignments` links `employees` to `brand_processes` with an `allocation_role` (`PRIMARY`, `SECONDARY`, `FLOATING_BACKUP`).  
This decoupling allows an employee to be dedicated to one brand, split across multiple processes, or designated as a floating backup without any schema changes.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?
Roster generation uses a **Multi-Pass Constraint Satisfaction Problem (CSP) Heuristic**:
- **Pass 1 (Immutable Base)**: Locks approved leaves, comp-offs, and company holidays from `employee_availability`.
- **Pass 2 (Single-Resource Anchor)**: Identifies 1-to-1 assignments. If the brand operates on day $d$ and the employee is available, schedules `WORKING`. If closed, schedules `WEEKLY_OFF`. If the employee has approved leave, the leave takes precedence and the resulting gap is left for backup assignment.
- **Pass 3 (Multi-Resource Balancing)**: For multi-employee brands, sorts eligible candidates using a fairness/fatigue score:
  $$\text{FairnessScore} = 2 \times \text{DaysWorkedMonthToDate} + 3 \times \text{ConsecutiveDays}$$
  Top candidates receive `WORKING`; remaining candidates receive rotational `WEEKLY_OFF`.
- **Pass 4 (Labor Standard Normalization)**: Distributes weekly-off quotas (2 days off/week) and assigns floaters to standby.
- **Pass 5 (Validation Suite)**: Evaluates hard constraints (coverage gaps, double-booking, leave violations) and soft constraints (consecutive days worked $\le 6$).

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?
- **Single-Resource Brands (~80%)**: Evaluated first as rigid hard anchors. The sole assigned employee must work whenever the brand operates, creating a potential single-point-of-failure (SPOF).
- **Multi-Resource Brands (~20%)**: Evaluated using rotational load-balancing. When 2–3 employees share a brand or process (e.g., Pulse 24/7 or Zenith), the engine staggers their weekly offs to maintain the required headcount $R_d$ every single day without overworking any individual.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?
When a dedicated employee (e.g., Sneha Rao) takes approved leave on an operating day:
1. The engine respects the hard employee constraint (the approved leave is inviolable).
2. The brand's coverage drops to 0, which the validator flags as a `CRITICAL_HARD_STOP: GAP_ZERO_COVERAGE`.
3. The **Backup Recommendation Service** scans candidate employees who:
   - Belong to the same operational pod,
   - Are cross-trained or designated `FLOATING_BACKUP`,
   - Are currently unscheduled or on standby,
   - Do not violate consecutive-days fatigue rules.
4. The system presents the ranked substitute (e.g., Vikram Patel) with an immediate **"Apply Backup"** button in the conflict resolution drawer.

### 5. How does your system handle conflicting requirements or insufficient staffing?
We enforce a strict **Constraint Priority Hierarchy**:
1. **P0 (Absolute Hard Constraint)**: Approved Employee Leaves & Comp-offs.
2. **P1 (Client SLA Hard Constraint)**: Brand Operating Calendar Coverage.
3. **P2 (Labor Standards & Fatigue)**: Max 6 consecutive days worked, weekly off quotas.
4. **P3 (Preferences)**: Specific preferred days off (e.g., Sunday).  
If a brand cannot be staffed because all qualified employees are on leave or fully booked, the engine does **not** silently invent invalid assignments. Instead, it generates the roster with an explicit `CRITICAL_HARD_STOP` conflict, flags the exact gap date, and prompts the manager to reallocate cross-pod floaters or request overtime.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?
- **Automated**:
  - Baseline monthly schedule generation across all 32 employees.
  - Calendar rule evaluation (365 continuous vs. business days vs. holidays).
  - Rotational weekly-off distribution for multi-resource brands.
  - Conflict detection across all hard and soft constraints.
  - Backup candidate ranking and scoring.
- **Human Control**:
  - Final decision on emergency substitutions (e.g., approving a cross-pod floater).
  - Manual shift overrides for unexpected operational surges.
  - Final Roster Publishing (transitioning from `DRAFT` to `PUBLISHED`).  
*Rationale*: Operations managers possess soft contextual knowledge (client sentiment, employee personal emergencies) that pure mathematical solvers lack. The tool serves as an intelligent copilot that handles the combinatorial heavy lifting while keeping human decision-makers in command.

### 7. If the company doubled its team and brand count, what would you change about your solution?
1. **Database Layer**: Add database partitioning on `roster_assignments` by `roster_id` or `(year, month)`. Add Redis caching for frequently accessed organization metadata.
2. **Solving Engine**: Transition the greedy heuristic pass into an integer linear programming (ILP) or WebAssembly-compiled constraint solver (e.g., Google OR-Tools or MiniZinc) running asynchronously in a background worker queue (BullMQ / Celery).
3. **Multi-Tenancy & RBAC**: Introduce granular permissions separating Pod Leads (can only view and swap within their pod) from Operations Directors (company-wide override authority).

### 8. If you had one additional week to work on this, what would you improve first?
1. **Shift Swapping Marketplace**: An employee-facing portal where agents can request and propose peer shift swaps, automatically simulated and validated by the conflict engine before reaching the manager for approval.
2. **Shift Timing Granularity**: Support for morning, afternoon, and night shifts (24/7 rotational shifts) with automated minimum rest period (12-hour turnaround) validation.
3. **Export & Integrations**: 1-click export to Google Sheets / CSV and automated Slack/Email shift notifications when a published roster changes.

---

## 🛠️ Local Development Setup

### Prerequisites
- Node.js >= 18
- npm >= 9

### 1. Clone & Install
```bash
git clone <repo-url>
cd AI_Internship

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Environment Configuration
Create `server/.env` based on `.env.example`:
```env
PORT=5000
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
```

### 3. Run Development Servers
In two separate terminals:

**Terminal 1 (Backend API & Engine):**
```bash
cd server
npm run dev
# Running on http://localhost:5000
```

**Terminal 2 (Frontend Client):**
```bash
cd client
npm run dev
# Running on http://localhost:5173
```

### 4. Run Unit Tests
```bash
cd server
npm test
```
