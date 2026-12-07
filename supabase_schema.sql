-- UniManage Complete Live Schema (Idempotent)
-- Supabase SQL Editor mein run karein. Existing tables safe rahengi.

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'student' check (role in ('admin', 'teacher', 'student')),
  created_at timestamptz not null default now()
);

-- 2. STUDENTS
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  student_code text unique not null,
  name text not null,
  dept text not null,
  semester int not null default 1,
  status text not null default 'Active',
  joined date not null default current_date,
  created_at timestamptz not null default now()
);

-- 3. TEACHERS
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  name text not null,
  dept text not null,
  email text,
  created_at timestamptz not null default now()
);

-- 4. COURSES
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  teacher_id uuid references public.teachers(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 5. ENROLLMENTS
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- 6. ATTENDANCE
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'late', 'absent')),
  created_at timestamptz not null default now(),
  unique (enrollment_id, date)
);

-- 7. RESULTS
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  title text not null,
  max_marks numeric not null default 100,
  marks numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (enrollment_id, title)
);

-- 8. FEES
create table if not exists public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  category text not null,
  amount numeric not null,
  paid boolean not null default false,
  due_date date,
  created_at timestamptz not null default now()
);

-- 9. APPLICATIONS (Admissions Funnel)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_name text,
  stage text not null check (stage in ('applied', 'interviewed', 'admitted', 'enrolled')),
  created_at timestamptz not null default now()
);

-- 10. ANNOUNCEMENTS (Notices)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  message text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 11. ASSIGNMENTS
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  due_date date,
  created_at timestamptz not null default now()
);

-- 12. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 13. CAMPUS EVENTS (Notices & Events Management)
create table if not exists public.campus_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  location text,
  category text not null default 'Campus Event',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 14. CONTENT MANAGEMENT SYSTEM (CMS)
create table if not exists public.cms_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  category text not null default 'Campus Guide',
  summary text,
  body text not null,
  published boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 15. STUDENT SERVICES REQUESTS
create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  service_type text not null,
  subject text not null,
  details text not null,
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Approved', 'Rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);

-- HELPER ROLE FUNCTION
create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- SIGNUP TRIGGER: automatically creates profile + student/teacher row
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(new.raw_user_meta_data->>'requested_role', 'student');
  full_name text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  dept text := coalesce(nullif(new.raw_user_meta_data->>'dept', ''), 'Computer Science');
  sem int := coalesce(nullif(new.raw_user_meta_data->>'semester', '')::int, 1);
begin
  if req_role not in ('student', 'teacher') then
    req_role := 'student';
  end if;

  insert into public.profiles (id, full_name, role)
  values (new.id, full_name, req_role)
  on conflict (id) do nothing;

  if req_role = 'teacher' then
    insert into public.teachers (profile_id, name, dept, email)
    values (new.id, full_name, dept, new.email)
    on conflict (profile_id) do nothing;
  else
    insert into public.students (profile_id, student_code, name, dept, semester, status)
    values (new.id, 'ST-' || substr(replace(new.id::text, '-', ''), 1, 6), full_name, dept, sem, 'Active')
    on conflict (profile_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.teachers enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.attendance enable row level security;
alter table public.results enable row level security;
alter table public.fees enable row level security;
alter table public.applications enable row level security;
alter table public.announcements enable row level security;
alter table public.assignments enable row level security;
alter table public.notifications enable row level security;
alter table public.campus_events enable row level security;
alter table public.cms_items enable row level security;
alter table public.service_requests enable row level security;

-- Drop & recreate policies cleanly
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','students','teachers','courses','enrollments','attendance','results',
    'fees','applications','announcements','assignments','notifications',
    'campus_events','cms_items','service_requests'
  ] loop
    execute format('drop policy if exists "admin_all_%s" on public.%I', t, t);
    execute format('create policy "admin_all_%s" on public.%I for all using (public.current_role() = ''admin'') with check (public.current_role() = ''admin'')', t, t);
  end loop;
end $$;

-- Profiles: users read own profile
drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles for select using (id = auth.uid());

-- Students: read own record; teachers can read enrolled students
drop policy if exists "students_read_self_or_teacher" on public.students;
create policy "students_read_self_or_teacher" on public.students for select
using (profile_id = auth.uid() or public.current_role() = 'teacher');

-- Teachers: authenticated users can read teachers list (for course display)
drop policy if exists "teachers_read_auth" on public.teachers;
create policy "teachers_read_auth" on public.teachers for select using (auth.uid() is not null);

-- Courses: authenticated users can read courses
drop policy if exists "courses_read_auth" on public.courses;
create policy "courses_read_auth" on public.courses for select using (auth.uid() is not null);

-- Enrollments: student reads own; teacher reads enrollments in their courses
drop policy if exists "enrollments_read_scoped" on public.enrollments;
create policy "enrollments_read_scoped" on public.enrollments for select
using (
  exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid())
  or exists (
    select 1 from public.courses c
    join public.teachers t on t.id = c.teacher_id
    where c.id = course_id and t.profile_id = auth.uid()
  )
);

-- Attendance: student reads own; teacher manages attendance for their courses
drop policy if exists "attendance_student_read" on public.attendance;
create policy "attendance_student_read" on public.attendance for select
using (
  exists (
    select 1 from public.enrollments e
    join public.students s on s.id = e.student_id
    where e.id = enrollment_id and s.profile_id = auth.uid()
  )
);

drop policy if exists "attendance_teacher_manage" on public.attendance;
create policy "attendance_teacher_manage" on public.attendance for all
using (
  exists (
    select 1 from public.enrollments e
    join public.courses c on c.id = e.course_id
    join public.teachers t on t.id = c.teacher_id
    where e.id = enrollment_id and t.profile_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.enrollments e
    join public.courses c on c.id = e.course_id
    join public.teachers t on t.id = c.teacher_id
    where e.id = enrollment_id and t.profile_id = auth.uid()
  )
);

-- Results: student reads own; teacher manages results for their courses
drop policy if exists "results_student_read" on public.results;
create policy "results_student_read" on public.results for select
using (
  exists (
    select 1 from public.enrollments e
    join public.students s on s.id = e.student_id
    where e.id = enrollment_id and s.profile_id = auth.uid()
  )
);

drop policy if exists "results_teacher_manage" on public.results;
create policy "results_teacher_manage" on public.results for all
using (
  exists (
    select 1 from public.enrollments e
    join public.courses c on c.id = e.course_id
    join public.teachers t on t.id = c.teacher_id
    where e.id = enrollment_id and t.profile_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.enrollments e
    join public.courses c on c.id = e.course_id
    join public.teachers t on t.id = c.teacher_id
    where e.id = enrollment_id and t.profile_id = auth.uid()
  )
);

-- Fees: student reads own fees
drop policy if exists "fees_student_read" on public.fees;
create policy "fees_student_read" on public.fees for select
using (exists (select 1 from public.students s where s.id = student_id and s.profile_id = auth.uid()));

-- Announcements: all authenticated read; teachers create/delete their own
drop policy if exists "announcements_read_auth" on public.announcements;
create policy "announcements_read_auth" on public.announcements for select using (auth.uid() is not null);

drop policy if exists "announcements_teacher_insert" on public.announcements;
create policy "announcements_teacher_insert" on public.announcements for insert
with check (public.current_role() = 'teacher' and created_by = auth.uid());

drop policy if exists "announcements_teacher_delete" on public.announcements;
create policy "announcements_teacher_delete" on public.announcements for delete
using (public.current_role() = 'teacher' and created_by = auth.uid());

-- Assignments: all authenticated read; teachers manage for their courses
drop policy if exists "assignments_read_auth" on public.assignments;
create policy "assignments_read_auth" on public.assignments for select using (auth.uid() is not null);

drop policy if exists "assignments_teacher_manage" on public.assignments;
create policy "assignments_teacher_manage" on public.assignments for all
using (
  exists (
    select 1 from public.courses c
    join public.teachers t on t.id = c.teacher_id
    where c.id = course_id and t.profile_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.courses c
    join public.teachers t on t.id = c.teacher_id
    where c.id = course_id and t.profile_id = auth.uid()
  )
);

-- Notifications: authenticated read/insert/update
drop policy if exists "notifications_auth" on public.notifications;
create policy "notifications_auth" on public.notifications for select using (auth.uid() is not null);
drop policy if exists "notifications_teacher_insert" on public.notifications;
create policy "notifications_teacher_insert" on public.notifications for insert with check (public.current_role() in ('admin', 'teacher'));

-- Campus Events: authenticated read
drop policy if exists "events_read_auth" on public.campus_events;
create policy "events_read_auth" on public.campus_events for select using (auth.uid() is not null);

-- CMS Items: authenticated users read published items
drop policy if exists "cms_read_published" on public.cms_items;
create policy "cms_read_published" on public.cms_items for select using (published = true and auth.uid() is not null);

-- Service Requests: user reads/creates/deletes own pending requests
drop policy if exists "service_req_user_read" on public.service_requests;
create policy "service_req_user_read" on public.service_requests for select using (user_id = auth.uid());

drop policy if exists "service_req_user_insert" on public.service_requests;
create policy "service_req_user_insert" on public.service_requests for insert with check (user_id = auth.uid());

drop policy if exists "service_req_user_delete" on public.service_requests;
create policy "service_req_user_delete" on public.service_requests for delete using (user_id = auth.uid() and status = 'Pending');
