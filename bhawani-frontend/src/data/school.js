export const school = {
 name:'Shree Bhawani Vidyapeeth Secondary School',
 nepali:'श्री भवानी विद्यापीठ माध्यमिक विद्यालय',
 address:'Khanigaun, Phalewas-5, Parbat, Gandaki Province, Nepal',
 phone:'+977-67-690526', established:'1953 AD / 2010 BS',
 website:'http://bhawanividhyapeeth.edu.np',
 sources:[
 ['School profile · Collegenp','https://www.collegenp.com/school/bhawani-vidyapeeth-secondary-school-parbat'],
 ['School location · Phalewas Municipality','https://phalewasmun.gov.np/sites/phalewasmun.gov.np/files/budget%20082-83%20phalewas.pdf'],
 ['Art workshop · Nepal Academy of Fine Arts','https://nafanepal.org/activities/%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A4%BF%E0%A4%95%E0%A4%BE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A4%B0%E0%A5%80%E0%A4%AF-%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%BF%E0%A4%AF%E0%A5%8B%E0%A4%97%E0%A4%BF/'],
 ['District quiz · Lokatantra Online','https://www.lokatantraonline.com/2024/03/28742/'],
 ['Historic school entrance · Radio Parbat','https://radioparbat.blogspot.com/2016/08/blog-post_8.html']
 ] 
};
export const image = file => import.meta.env.BASE_URL+'images/'+file;
export const programs=[
 {title:'Early Childhood',level:'ECD • Pre-primary',icon:'Sprout',description:'A welcoming start to school life, with play, exploration and learning together.'},
 {title:'Basic Education',level:'Grades 1–8',icon:'BookOpen',description:'Build strong foundations in language, mathematics, science and social learning.'},
 {title:'Secondary Education',level:'Grades 9–10',icon:'GraduationCap',description:'Develop academic confidence and prepare for the Secondary Education Examination (SEE).'},
 {title:'+2 Management',level:'Grades 11–12 · NEB',icon:'ChartNoAxesCombined',description:'Explore business, accounting, economics and management fundamentals.'},
 {title:'+2 Education',level:'Grades 11–12 · NEB',icon:'Users',description:'Study education and develop an understanding of teaching, learning and society.'}
];
export const facilities=[['Library','BookOpen'],['Science laboratory','FlaskConical'],['Computer laboratory','Monitor'],['Sports & recreation','Trophy'],['Multimedia classrooms','Presentation'],['Music & dance','Music'],['Counselling','HeartHandshake'],['Scholarships','GraduationCap']];
export const gallery=[
 {id:'campus',title:'Morning assembly',category:'Campus',file:'campus.png',credit:'Collegenp',source:school.sources[0][1]},
 {id:'quiz',title:'District-level science and mathematics quiz',category:'Academic',file:'quiz.jpg',credit:'Lokatantra Online',source:school.sources[3][1]},
 {id:'art',title:'Municipal painting workshop',category:'Culture',file:'art-workshop.jpg',credit:'Nepal Academy of Fine Arts',source:school.sources[2][1]},
 {id:'group',title:'Art workshop participants',category:'Culture',file:'art-group.jpg',credit:'Nepal Academy of Fine Arts',source:school.sources[2][1]},
 {id:'gate',title:'Historic school entrance',category:'Campus',file:'entrance.jpg',credit:'Radio Parbat (2016)',source:school.sources[4][1]}
];
export const news=[
 {id:'art-event',type:'Event',title:'Municipal painting workshop and fine arts interaction',date:'2025-12-22',body:'The Nepal Academy of Fine Arts documented a painting workshop and interaction organised in cooperation with the school and Phalewas Municipality.',source:school.sources[2][1]},
 {id:'quiz-event',type:'News',title:'District-level science and mathematics quiz',date:'',body:'Local news documented a district-level quiz held at the school, bringing together teams from secondary schools in Parbat.',source:school.sources[3][1]},
 {id:'demo-admission',type:'Notice',title:'Admission information and enquiry',date:'2026-12-20',body:'Contact the school office to confirm availability, required documents and the next admission schedule.',demo:true},
 {id:'demo-exam',type:'Exam',title:'Sample examination routine',date:'2026-12-20',body:'Demonstration notice. Official examination routines will be published when the school connects its backend.',demo:true}
];
export const nav=[['home','Home','गृहपृष्ठ'],['about','About','हाम्रो बारेमा'],['academics','Academics','शैक्षिक कार्यक्रम'],['updates','Notices & Events','सूचना तथा कार्यक्रम'],['gallery','Gallery','ग्यालरी'],['admissions','Admissions','भर्ना'],['contact','Contact','सम्पर्क']];
