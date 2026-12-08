export type RosterStatus =
  | "WORK"
  | "WEEK_OFF"
  | "LEAVE"
  | "COMP_OFF"
  | "HOLIDAY";
export type LeaveType = "LEAVE" | "COMP_OFF";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";
export type CalendarRule = "ALL_DAYS" | "NO_HOLIDAYS" | "NO_SUNDAYS_HOLIDAYS";



export type Employee = {
  id: number;
  name: string;
  pod_id: number | null;
  offs_per_week: number;
  preferred_off_days: number[];
  is_active: boolean;
  created_at: string;
};

export type Pod ={
  id:number;
  name :string;
    lead_id: number | null;
  created_at:string;
}

export type Brand = {
   id:number;
   name:string;
   created_at:string;
}

export type Process = {
     id:number;
      brand_id:number;
      name:string;
      calendar_rule:CalendarRule;
      min_staff:number;
      created_at:string;
}

export type Assignment = {
  id: number;
  employee_id: number;
  process_id: number;
  is_backup: boolean;
  created_at: string;
};
export type Holiday = {
  id: number;
  date: string; 
  name: string;
};

export type Leave = {
  id: number;
  employee_id: number;
  date: string;
  type: LeaveType;
  status: LeaveStatus;
  reason: string | null;
  created_at: string;
};

export type RosterEntry = {
  id?: number; 
  employee_id: number;
  date: string;
  status: RosterStatus;
  is_manual: boolean;
  cover_process_id: number | null;
  note: string | null;
  updated_at?: string; 
}

export type ConflictType = "COVERAGE_GAP" | "NO_SAFE_OFF" | "PREFERENCE_BROKEN";

export type Conflict = {
  type: ConflictType;
  severity: "HARD" | "SOFT";
  date: string;
  process_id?: number;
  employee_id?: number;
  message: string;             
  suggested_backup_ids?: number[];
};

export type RosterResult = {
  entries: RosterEntry[];
  conflicts: Conflict[];
};