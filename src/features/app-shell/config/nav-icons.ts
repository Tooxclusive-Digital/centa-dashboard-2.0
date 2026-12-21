import {
  ActivityIcon,
  BanIcon,
  BookmarkIcon,
  BoxIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  ChartIcon,
  CheckCircleIcon,
  ChecklistIcon,
  ClockIcon,
  FileTextIcon,
  FolderIcon,
  FunnelIcon,
  GiftIcon,
  GraduationCapIcon,
  GridIcon,
  HeartIcon,
  HistoryIcon,
  InboxIcon,
  LayersIcon,
  MapPinIcon,
  MegaphoneIcon,
  MessageIcon,
  NetworkIcon,
  PieChartIcon,
  PlayIcon,
  ReceiptIcon,
  RepeatIcon,
  ScaleIcon,
  SendIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SlidersIcon,
  StarIcon,
  SunIcon,
  TargetIcon,
  UserIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";

/**
 * The icon beside each item inside a sidebar menu, by its label. The same
 * kind of page gets the same icon in every module: every "Reports" is a
 * chart, every settings page a cog.
 */
export const NAV_CHILD_ICONS: Record<string, IconComponent> = {
  // In every module
  "Setup checklist": ChecklistIcon,
  Overview: GridIcon,
  Reports: ChartIcon,
  Settings: SettingsIcon,
  "General settings": SettingsIcon,
  Templates: FileTextIcon,

  // Hiring
  Jobs: BriefcaseIcon,
  Calendar: CalendarIcon,
  "Talent pool": StarIcon,
  Offers: SendIcon,
  Pipeline: FunnelIcon,
  Scorecards: CheckCircleIcon,
  "Email templates": FileTextIcon,
  "Offer templates": FileTextIcon,

  // Staff
  Onboarding: UserPlusIcon,
  Employees: UsersIcon,
  Teams: LayersIcon,
  Offboarding: UserMinusIcon,
  Offices: MapPinIcon,
  Departments: BuildingIcon,
  "Job roles": BriefcaseIcon,
  "Org chart": NetworkIcon,
  "Onboarding templates": FileTextIcon,
  "Offboarding process": ChecklistIcon,

  // Performance
  Appraisals: StarIcon,
  Tasks: CheckCircleIcon,
  KPIs: ActivityIcon,
  "My KPIs": ActivityIcon,
  Objectives: TargetIcon,
  "1-on-1s": UsersIcon,
  Calibration: ScaleIcon,
  "360° feedback": MessageIcon,
  Feedback: MessageIcon,
  "Task policies": ShieldCheckIcon,
  "Feedback settings": SettingsIcon,
  "Values & competencies": HeartIcon,

  // Culture
  Feed: MegaphoneIcon,
  Shoutouts: HeartIcon,
  Celebrations: GiftIcon,
  "Feed and values": StarIcon,
  "Reported messages": ShieldCheckIcon,

  // Attendance
  Timesheet: ClockIcon,
  Rota: CalendarIcon,
  "Attendance settings": SettingsIcon,
  "Shift management": RepeatIcon,
  "Attendance summary": ChartIcon,
  "Shift reports": ChartIcon,
  "Department summary": BuildingIcon,

  // Leave
  "Leave management": InboxIcon,
  "Leave settings": SettingsIcon,
  "Leave types & policies": LayersIcon,
  "Blocked days": BanIcon,
  "Reserved days": BookmarkIcon,
  Holidays: SunIcon,
  "Leave utilization": ChartIcon,
  "Leave balance": PieChartIcon,

  // Payroll
  "Run payroll": PlayIcon,
  "Payroll history": HistoryIcon,
  "Salary advance": WalletIcon,
  Remittances: SendIcon,
  "Pay schedules": CalendarIcon,
  "Pay groups": LayersIcon,
  "Pay adjustments": SlidersIcon,
  "Cost centers": FolderIcon,

  // Assets
  "Assets management": BoxIcon,
  Requests: InboxIcon,
  Health: ActivityIcon,

  // My HR
  "Profile and payslips": UserIcon,
  "My learning": GraduationCapIcon,
  Leave: CalendarIcon,
  Reimbursements: ReceiptIcon,
  Benefits: GiftIcon,
  Assets: BoxIcon,
};
