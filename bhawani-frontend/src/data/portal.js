export const menu={
 Administrator:[['Overview','LayoutDashboard'],['Admissions','ClipboardList'],['Students','GraduationCap'],['Teachers','Users'],['Attendance','CalendarCheck'],['Examinations','FileText'],['Results','Award'],['Fees','Wallet'],['Notices','Megaphone'],['Reports','ChartNoAxesCombined'],['Messages','MessageSquare']],
 Teacher:[['Overview','LayoutDashboard'],['Attendance','CalendarCheck'],['Assignments','ClipboardList'],['Results','Award'],['Routine','CalendarDays'],['Messages','MessageSquare']],
 Student:[['Overview','LayoutDashboard'],['Attendance','CalendarCheck'],['Assignments','ClipboardList'],['Results','Award'],['Fees','Wallet'],['Library','LibraryBig'],['Routine','CalendarDays'],['Messages','MessageSquare']],
 Parent:[['Overview','LayoutDashboard'],['Children','Users'],['Attendance','CalendarCheck'],['Assignments','ClipboardList'],['Results','Award'],['Fees','Wallet'],['Messages','MessageSquare']]
};
export const definitions={
 Admissions:{key:'admissions',fields:['id','name','grade','status','date'],defaults:[],options:{status:['Submitted','Under review','Approved','Enrolled','Rejected']}},
 Students:{key:'students',fields:['id','name','grade','guardian','status'],defaults:[{id:'ST-001',name:'Demo Student',grade:'Grade 9',guardian:'Demo Guardian',status:'Active'},{id:'ST-002',name:'Sample Learner',grade:'Grade 10',guardian:'Sample Guardian',status:'Active'}],options:{status:['Active','Inactive']}},
 Teachers:{key:'teachers',fields:['id','name','subject','email','status'],defaults:[{id:'TC-001',name:'Demo Teacher',subject:'Mathematics',email:'teacher@demo.school',status:'Active'}],options:{status:['Active','Inactive']}},
 Attendance:{key:'attendance',fields:['id','student','date','grade','status'],defaults:[{id:'AT-001',student:'Demo Student',date:'2026-12-19',grade:'Grade 9',status:'Present'},{id:'AT-002',student:'Sample Learner',date:'2026-12-19',grade:'Grade 10',status:'Absent'}],options:{status:['Present','Absent','Late','Excused']}},
 Examinations:{key:'exams',fields:['id','exam','subject','grade','date','status'],defaults:[{id:'EX-001',exam:'Terminal exam (demo)',subject:'Mathematics',grade:'Grade 9',date:'2026-12-24',status:'Scheduled'}],options:{status:['Scheduled','Completed','Cancelled']}},
 Results:{key:'results',fields:['id','student','exam','subject','marks','status'],defaults:[{id:'RS-001',student:'Demo Student',exam:'First term',subject:'Mathematics',marks:'78/100',status:'Published'},{id:'RS-002',student:'Demo Student',exam:'First term',subject:'English',marks:'84/100',status:'Published'}],options:{status:['Draft','Published']}},
 Fees:{key:'fees',fields:['id','student','description','amount','status'],defaults:[{id:'FE-001',student:'Demo Student',description:'Monthly fee (demo)',amount:'1000',status:'Pending'}],options:{status:['Pending','Paid','Waived']}},
 Notices:{key:'notices',fields:['id','type','title','date','body'],defaults:[],options:{type:['Notice','News','Event','Exam']}},
 Assignments:{key:'assignments',fields:['id','title','subject','grade','date','status'],defaults:[{id:'AS-001',title:'Practice algebra problems',subject:'Mathematics',grade:'Grade 9',date:'2026-12-24',status:'Assigned'}],options:{status:['Assigned','Submitted','Reviewed']}},
 Routine:{key:'routine',fields:['id','day','time','subject','grade'],defaults:[{id:'RT-001',day:'Sunday',time:'10:00 AM',subject:'Mathematics',grade:'Grade 9'},{id:'RT-002',day:'Sunday',time:'11:00 AM',subject:'English',grade:'Grade 9'}]},
 Library:{key:'library',fields:['id','title','author','status'],defaults:[{id:'LB-001',title:'Basic Algebra',author:'Sample author',status:'Available'},{id:'LB-002',title:'English Reader',author:'Sample author',status:'Borrowed'}]},
 Children:{key:'children',fields:['id','name','grade','status'],defaults:[{id:'ST-001',name:'Demo Student',grade:'Grade 9',status:'Active'}]},
 Messages:{key:'messages',fields:['id','from','to','subject','message','date'],defaults:[]}
};
export const allowedEdit=(role,module)=>role==='Administrator'||(role==='Teacher'&&['Attendance','Assignments','Results','Messages'].includes(module))||module==='Messages';
