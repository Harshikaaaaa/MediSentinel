import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      "title": "MediSentinel",
      "report_symptom": "Report Symptom",
      "heatmap": "Risk Heatmap",
      "age_group": "Age Group",
      "gender": "Gender",
      "symptom": "Symptom",
      "submit": "Submit Report",
      "select_village": "Select Village",
      "success": "Report submitted successfully."
    }
  },
  hi: {
    translation: {
      "title": "मेडीसेंटिनल",
      "report_symptom": "लक्षण की रिपोर्ट करें",
      "heatmap": "जोखिम हीटमैप",
      "age_group": "आयु वर्ग",
      "gender": "लिंग",
      "symptom": "लक्षण",
      "submit": "रिपोर्ट जमा करें",
      "select_village": "गाँव चुनें",
      "success": "रिपोर्ट सफलतापूर्वक जमा की गई।"
    }
  },
  ta: {
    translation: {
      "title": "மெடிசென்டினல்",
      "report_symptom": "அறிகுறியை அறிக்கை செய்",
      "heatmap": "ஆபத்து வெப்பப் படம்",
      "age_group": "வயது பிரிவு",
      "gender": "பாலினம்",
      "symptom": "அறிகுறி",
      "submit": "அறிக்கையை சமர்ப்பி",
      "select_village": "கிராமத்தைத் தேர்ந்தெடு",
      "success": "அறிக்கை வெற்றிகரமாக சமர்ப்பிக்கப்பட்டது."
    }
  },
  te: {
    translation: {
      "title": "మెడిసెంటినెల్",
      "report_symptom": "లక్షణం నివేదించండి",
      "heatmap": "ప్రమాద హీట్మ్యాప్",
      "age_group": "వయస్సు సమూహం",
      "gender": "లింగం",
      "symptom": "లక్షణం",
      "submit": "నివేదికను సమర్పించండి",
      "select_village": "గ్రామాన్ని ఎంచుకోండి",
      "success": "నివేదిక విజయవంతంగా సమర్పించబడింది."
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;

// Updated by Harshika
