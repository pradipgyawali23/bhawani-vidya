import React, { useEffect } from "react";
import { NavDropdown } from "../../shared/components/NavDropdown";
import { nepali, t } from "../../i18n/i18n";

export const local = (en, ne) => (nepali ? ne : en);
export const sections = [
  ["introduction", "Introduction", "परिचय"],
  ["history", "School history", "विद्यालयको इतिहास"],
  ["values", "Core values", "मूल मान्यता"],
  ["strengths", "Core strengths", "विशेषता"],
  ["vision", "Vision and mission", "दृष्टि र उद्देश्य"],
  ["learning", "Learning principles", "सिकाइका सिद्धान्त"],
  ["team", "Our team", "हाम्रो टोली"],
];
function reveal(id) {
  const node = document.getElementById("about-" + id);
  if (!node) return;
  node.focus({ preventScroll: true });
  node.scrollIntoView({ block: "start" });
}
export function useAboutSection() {
  const id = location.hash.split("/")[1];
  useEffect(() => {
    if (!sections.some(([key]) => key === id)) return;
    const frame = requestAnimationFrame(() => reveal(id));
    return () => cancelAnimationFrame(frame);
  }, [id]);
}
export function AboutMenu(props) {
  return (
    <NavDropdown {...props} id="about-links" label={t("About us")}>
      {sections.map(([id, en, ne]) => (
        <a
          key={id}
          href={"#About/" + id}
          aria-current={
            location.hash === "#About/" + id ? "location" : undefined
          }
          onClick={() => {
            if (location.hash === "#About/" + id)
              requestAnimationFrame(() => reveal(id));
          }}
        >
          {local(en, ne)}
        </a>
      ))}
    </NavDropdown>
  );
}
const topics = {
  values: [
    [
      "Respect",
      "सम्मान",
      "Give classmates time to explain their ideas and listen before responding.",
      "साथीलाई आफ्ना विचार राख्न समय दिऔँ र जवाफ दिनुअघि ध्यान दिएर सुनौँ।",
    ],
    [
      "Responsibility",
      "जिम्मेवारी",
      "Keep track of deadlines, submit original work and ask for help early.",
      "समयसीमा ख्याल गरौँ, आफ्नै काम बुझाऔँ र आवश्यक परे समयमै सहयोग मागौँ।",
    ],
    [
      "Community",
      "समुदाय",
      "Share learning with family and contribute to school activities alongside other students.",
      "परिवारसँग सिकाइ बाँडौँ र साथीहरूसँग विद्यालयका गतिविधिमा सहभागी बनौँ।",
    ],
  ],
  strengths: [
    [
      "A local path to Grade 12",
      "गाउँमै कक्षा १२ सम्म",
      "Students can continue from basic education through secondary school in Khanigaun, including the two years after SEE.",
      "खानीगाउँमै आधारभूत तहदेखि एसईईपछिका दुई वर्षसहित कक्षा १२ सम्म पढ्न सकिन्छ।",
    ],
    [
      "Choices after SEE",
      "एसईईपछि विकल्प",
      "Education introduces the study of teaching and learning. Management explores how organisations manage money and resources.",
      "शिक्षा धारमा शिक्षण र सिकाइ तथा व्यवस्थापन धारमा संस्थाको आर्थिक र स्रोत व्यवस्थापनबारे अध्ययन हुन्छ।",
    ],
    [
      "School and home",
      "विद्यालय र घर",
      "Linked parent accounts show attendance, homework and published results for each child.",
      "अभिभावक खातामा जोडिएका हरेक विद्यार्थीको हाजिरी, गृहकार्य र प्रकाशित नतिजा हेर्न सकिन्छ।",
    ],
  ],
  learning: [
    [
      "Ask a local question",
      "स्थानीय प्रश्न सोधौँ",
      "How much water does a household use in a week? Start with a question that can be explored at home.",
      "एक हप्तामा घरमा कति पानी प्रयोग हुन्छ? घरमै खोज्न सकिने प्रश्नबाट सुरु गरौँ।",
    ],
    [
      "Gather evidence",
      "प्रमाण जुटाऔँ",
      "Record daily estimates in litres, compare the figures and draw a chart to explain the differences.",
      "दैनिक अनुमान लिटरमा टिपौँ, तथ्याङ्क दाँजौँ र अन्तर देखाउन चित्र बनाऔँ।",
    ],
    [
      "Explain and revise",
      "व्याख्या र सुधार गरौँ",
      "Present a finding to classmates. Check the calculations together and revise the conclusion if needed.",
      "निष्कर्ष कक्षामा राखौँ। सँगै हिसाब जाँचौँ र आवश्यक परे निष्कर्ष सुधारौँ।",
    ],
  ],
};
export function Topic({ id }) {
  const [, en, ne] = sections.find(([key]) => key === id);
  return (
    <section className="about-topic" id={"about-" + id} tabIndex={-1}>
      <h2>{local(en, ne)}</h2>
      {id === "learning" && (
        <p>
          {local(
            "A sample project for students and families in Khanigaun",
            "खानीगाउँका विद्यार्थी र परिवारका लागि नमुना परियोजना",
          )}
        </p>
      )}
      <div>
        {topics[id].map(([a, b, c, d]) => (
          <div key={a}>
            <h3>{local(a, b)}</h3>
            <p>{local(c, d)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
