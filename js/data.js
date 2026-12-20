// ShiftFlow demo data — fictional team for a small café / service business.
// Shifts are seeded relative to the Monday of the current week (dayOffset 0 = Monday)
// so the demo always opens on a realistic, populated rota.
window.SHIFTFLOW_SEED = {
  business: "BrightBean Café & Kitchen",
  currency: "£",
  roles: ["Manager", "Supervisor", "Front Desk", "Barista", "Chef", "Cleaner", "Driver"],
  locations: ["Main floor", "Kitchen", "Counter", "Delivery", "Office"],
  employees: [
    { id: "e1",  name: "Amelia Hart",  role: "Manager",    rate: 18.5, maxHours: 40, color: "#0f766e" },
    { id: "e2",  name: "Noah Bennett", role: "Supervisor", rate: 15.0, maxHours: 40, color: "#2563eb" },
    { id: "e3",  name: "Priya Nair",   role: "Barista",    rate: 12.5, maxHours: 32, color: "#db2777" },
    { id: "e4",  name: "Liam O'Connor", role: "Chef",      rate: 16.0, maxHours: 40, color: "#ea580c" },
    { id: "e5",  name: "Sofia Rossi",  role: "Front Desk", rate: 12.0, maxHours: 28, color: "#7c3aed" },
    { id: "e6",  name: "Ethan Wright", role: "Barista",    rate: 12.5, maxHours: 36, color: "#0891b2" },
    { id: "e7",  name: "Maya Khan",    role: "Chef",       rate: 15.5, maxHours: 36, color: "#65a30d" },
    { id: "e8",  name: "Oliver Jones", role: "Cleaner",    rate: 11.5, maxHours: 24, color: "#9333ea" },
    { id: "e9",  name: "Grace Murphy", role: "Front Desk", rate: 12.0, maxHours: 32, color: "#c026d3" },
    { id: "e10", name: "Lucas Silva",  role: "Driver",     rate: 13.0, maxHours: 30, color: "#b45309" }
  ],
  // emp: employee id, or null for an open (unassigned) shift
  shifts: [
    // Monday
    { emp: "e1", dayOffset: 0, start: "08:00", end: "16:00", role: "Manager",    location: "Office",     breakMins: 30, status: "Confirmed", note: "Open up + supplier delivery" },
    { emp: "e3", dayOffset: 0, start: "07:30", end: "13:30", role: "Barista",    location: "Counter",    breakMins: 20, status: "Confirmed", note: "Morning rush" },
    { emp: "e4", dayOffset: 0, start: "09:00", end: "17:00", role: "Chef",       location: "Kitchen",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e5", dayOffset: 0, start: "10:00", end: "16:00", role: "Front Desk", location: "Main floor", breakMins: 20, status: "Confirmed", note: "" },
    { emp: "e8", dayOffset: 0, start: "16:00", end: "19:00", role: "Cleaner",    location: "Main floor", breakMins: 0,  status: "Confirmed", note: "Close-down clean" },
    // Tuesday
    { emp: "e2", dayOffset: 1, start: "08:00", end: "16:00", role: "Supervisor", location: "Main floor", breakMins: 30, status: "Confirmed", note: "Duty lead" },
    { emp: "e6", dayOffset: 1, start: "07:30", end: "13:30", role: "Barista",    location: "Counter",    breakMins: 20, status: "Confirmed", note: "" },
    { emp: "e7", dayOffset: 1, start: "09:00", end: "17:00", role: "Chef",       location: "Kitchen",    breakMins: 30, status: "Confirmed", note: "New menu prep" },
    { emp: "e9", dayOffset: 1, start: "11:00", end: "17:00", role: "Front Desk", location: "Main floor", breakMins: 20, status: "Pending",   note: "Awaiting confirmation" },
    { emp: "e10", dayOffset: 1, start: "12:00", end: "18:00", role: "Driver",    location: "Delivery",   breakMins: 20, status: "Confirmed", note: "Lunch deliveries" },
    // Wednesday
    { emp: "e1", dayOffset: 2, start: "08:00", end: "16:00", role: "Manager",    location: "Office",     breakMins: 30, status: "Confirmed", note: "Rota + payroll review" },
    { emp: "e3", dayOffset: 2, start: "07:30", end: "15:30", role: "Barista",    location: "Counter",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e4", dayOffset: 2, start: "09:00", end: "17:00", role: "Chef",       location: "Kitchen",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: null, dayOffset: 2, start: "16:00", end: "20:00", role: "Barista",    location: "Counter",    breakMins: 20, status: "Open",      note: "Evening cover needed" },
    { emp: "e8", dayOffset: 2, start: "16:00", end: "19:00", role: "Cleaner",    location: "Main floor", breakMins: 0,  status: "Confirmed", note: "" },
    // Thursday
    { emp: "e2", dayOffset: 3, start: "08:00", end: "16:00", role: "Supervisor", location: "Main floor", breakMins: 30, status: "Confirmed", note: "Duty lead" },
    { emp: "e6", dayOffset: 3, start: "07:30", end: "15:30", role: "Barista",    location: "Counter",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e7", dayOffset: 3, start: "09:00", end: "17:00", role: "Chef",       location: "Kitchen",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e5", dayOffset: 3, start: "10:00", end: "18:00", role: "Front Desk", location: "Main floor", breakMins: 30, status: "Confirmed", note: "Bookings desk" },
    { emp: "e10", dayOffset: 3, start: "12:00", end: "18:00", role: "Driver",    location: "Delivery",   breakMins: 20, status: "Pending",   note: "" },
    // Friday
    { emp: "e1", dayOffset: 4, start: "08:00", end: "17:00", role: "Manager",    location: "Office",     breakMins: 30, status: "Confirmed", note: "Weekend prep" },
    { emp: "e3", dayOffset: 4, start: "07:30", end: "15:30", role: "Barista",    location: "Counter",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e4", dayOffset: 4, start: "09:00", end: "18:00", role: "Chef",       location: "Kitchen",    breakMins: 30, status: "Confirmed", note: "Friday specials" },
    { emp: "e9", dayOffset: 4, start: "11:00", end: "19:00", role: "Front Desk", location: "Main floor", breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e6", dayOffset: 4, start: "15:00", end: "20:00", role: "Barista",    location: "Counter",    breakMins: 20, status: "Confirmed", note: "Evening service" },
    // Saturday
    { emp: "e2", dayOffset: 5, start: "09:00", end: "17:00", role: "Supervisor", location: "Main floor", breakMins: 30, status: "Confirmed", note: "Weekend duty lead" },
    { emp: "e3", dayOffset: 5, start: "08:30", end: "14:30", role: "Barista",    location: "Counter",    breakMins: 20, status: "Confirmed", note: "Brunch rush" },
    { emp: "e7", dayOffset: 5, start: "09:00", end: "17:00", role: "Chef",       location: "Kitchen",    breakMins: 30, status: "Confirmed", note: "" },
    { emp: "e5", dayOffset: 5, start: "10:00", end: "16:00", role: "Front Desk", location: "Main floor", breakMins: 20, status: "Confirmed", note: "" },
    { emp: null, dayOffset: 5, start: "16:00", end: "20:00", role: "Front Desk", location: "Main floor", breakMins: 20, status: "Open",      note: "Saturday evening cover" },
    // Sunday (intentionally light — shows the coverage-gap warnings)
    { emp: "e6", dayOffset: 6, start: "09:00", end: "15:00", role: "Barista",    location: "Counter",    breakMins: 20, status: "Confirmed", note: "Sunday opening" },
    { emp: "e8", dayOffset: 6, start: "14:00", end: "17:00", role: "Cleaner",    location: "Main floor", breakMins: 0,  status: "Confirmed", note: "Deep clean" }
  ]
};
