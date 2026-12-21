import { nepali } from "../../i18n/i18n";

const captions = [
  ["The school name above the courtyard", "प्राङ्गणमाथि विद्यालयको नाम"],
  ["At the entrance arch", "प्रवेशद्वारमा"],
  ["A gathering outside the classrooms", "कक्षाकोठाबाहिरको भेला"],
  ["The single-storey classroom wing", "एकतले कक्षाभवन"],
  ["Visitors arriving at the gate", "प्रवेशद्वारमा आगन्तुकहरू"],
  ["Benches facing the classroom block", "कक्षाभवनअगाडिका बेन्चहरू"],
  ["The school gate", "विद्यालयको मूल ढोका"],
  ["School bus in the courtyard", "प्राङ्गणमा विद्यालय बस"],
  ["Students working together outdoors", "बाहिर मिलेर काम गर्दै विद्यार्थीहरू"],
  ["A group photograph at school", "विद्यालयमा सामूहिक तस्बिर"],
  ["Students carrying flags", "झण्डा बोकेका विद्यार्थीहरू"],
  ["A view from the decorated stage", "सजाइएको मञ्चबाट देखिएको दृश्य"],
  ["Guests at the school programme", "विद्यालयको कार्यक्रममा अतिथिहरू"],
  ["The shaded courtyard", "छायाँ परेको प्राङ्गण"],
  ["The main building in Khanigaun", "खानीगाउँको मुख्य भवन"],
  ["A wide view of the school grounds", "विद्यालय परिसरको दृश्य"],
  ["Students gathered in a circle", "घेरामा भेला भएका विद्यार्थीहरू"],
  ["Students holding posters", "पोस्टर बोकेका विद्यार्थीहरू"],
  ["A group portrait with posters", "पोस्टरसहित सामूहिक तस्बिर"],
  ["Students crossing the courtyard", "प्राङ्गणमा हिँड्दै विद्यार्थीहरू"],
  ["Group activities on the school grounds", "विद्यालय परिसरमा सामूहिक गतिविधि"],
];

export function schoolPhoto(id) {
  const alt = captions[id][nepali ? 1 : 0];
  return { url: `/school-life/${id}.webp`, thumbnail: `/school-life/${id}-small.webp`, alt, caption: alt };
}

function collection(id, en, ne, ids) {
  const photos = ids.map(schoolPhoto);
  const title = nepali ? ne : en;
  return { id, title, category: title, body: photos[0].alt, photos };
}

export const schoolAlbums = [
  collection("grounds", "Around the campus", "विद्यालय परिसर", [14, 0, 1, 5, 3, 6, 7, 13, 15]),
  collection("outdoors", "Student life", "विद्यार्थी जीवन", [16, 8, 19, 20]),
  collection("celebrations", "School celebrations", "विद्यालय समारोह", [10, 11, 12, 4]),
  collection("community", "Our community", "हाम्रो समुदाय", [18, 17, 9, 2]),
];
