create table departments (
  id uuid primary key,
  name text not null unique,
  solicitor_review_required boolean not null default true
);

create table requests (
  id uuid primary key,
  public_id text not null unique,
  requester_name text not null,
  requester_email text not null,
  subject text not null,
  description text not null,
  department_id uuid references departments(id),
  status text not null,
  submitted_at timestamptz not null default now(),
  due_at timestamptz,
  current_reviewer_role text,
  created_by_user_id uuid,
  updated_at timestamptz not null default now()
);

create table request_attachments (
  id uuid primary key,
  request_id uuid not null references requests(id) on delete cascade,
  file_name text not null,
  storage_key text not null,
  mime_type text not null,
  byte_size bigint not null,
  uploaded_at timestamptz not null default now()
);

create table request_routes (
  id uuid primary key,
  request_id uuid not null references requests(id) on delete cascade,
  from_role text,
  to_role text not null,
  to_department_id uuid references departments(id),
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

create table redactions (
  id uuid primary key,
  attachment_id uuid not null references request_attachments(id) on delete cascade,
  page_number integer not null,
  x numeric not null,
  y numeric not null,
  width numeric not null,
  height numeric not null,
  exemption_code text,
  created_by_user_id uuid,
  created_at timestamptz not null default now()
);

create table audit_events (
  id uuid primary key,
  request_id uuid references requests(id) on delete cascade,
  actor_user_id uuid,
  action text not null,
  payload_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
