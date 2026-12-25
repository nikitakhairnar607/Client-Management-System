import { createContext, useContext, useState, useMemo } from 'react';

// Lightweight in-house i18n — no external library needed for a two-language
// toggle. Keys cover navigation + the most common on-screen labels; anything
// not in the dictionary just falls back to the English default passed by
// the caller (see Sidebar.jsx's `t(key) || label` pattern), so this never
// breaks a page that hasn't been translated yet.
const DICTIONARY = {
  en: {
    dashboard: 'Dashboard', clients: 'Clients', leads: 'Leads', deals: 'Deals Pipeline',
    tasks: 'Tasks', meetings: 'Meetings', communications: 'Communications', invoices: 'Invoices',
    catalog: 'Products & Services', documents: 'Documents', tickets: 'Support Tickets',
    employees: 'Employees', reports: 'Reports', activityLog: 'Activity Log', settings: 'Settings',
    search: 'Search clients, leads, invoices...', logout: 'Logout', addClient: 'Add Client',
    addLead: 'Add Lead', save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit',
    welcomeBack: 'Welcome back', signIn: 'Sign In', signInSubtitle: 'Sign in to your CRM dashboard.',
    totalClients: 'Total Clients', activeClients: 'Active Clients', totalRevenue: 'Total Revenue',
    totalLeads: 'Total Leads', notifications: 'Notifications', markAllRead: 'Mark all as read',
    bulkDelete: 'Delete Selected', bulkExport: 'Export Selected', healthScore: 'Health Score',
    leadScore: 'Lead Score', selectAll: 'Select all',
  },
  hi: {
    dashboard: 'डैशबोर्ड', clients: 'क्लाइंट्स', leads: 'लीड्स', deals: 'डील्स पाइपलाइन',
    tasks: 'टास्क', meetings: 'मीटिंग्स', communications: 'कम्युनिकेशन', invoices: 'इनवॉइस',
    catalog: 'प्रोडक्ट्स और सेवाएं', documents: 'दस्तावेज़', tickets: 'सपोर्ट टिकट',
    employees: 'कर्मचारी', reports: 'रिपोर्ट्स', activityLog: 'एक्टिविटी लॉग', settings: 'सेटिंग्स',
    search: 'क्लाइंट, लीड, इनवॉइस खोजें...', logout: 'लॉगआउट', addClient: 'नया क्लाइंट जोड़ें',
    addLead: 'नई लीड जोड़ें', save: 'सेव करें', cancel: 'रद्द करें', delete: 'हटाएं', edit: 'संपादित करें',
    welcomeBack: 'वापसी पर स्वागत है', signIn: 'साइन इन करें', signInSubtitle: 'अपने CRM डैशबोर्ड में साइन इन करें।',
    totalClients: 'कुल क्लाइंट्स', activeClients: 'सक्रिय क्लाइंट्स', totalRevenue: 'कुल रेवेन्यू',
    totalLeads: 'कुल लीड्स', notifications: 'सूचनाएं', markAllRead: 'सभी को पढ़ा हुआ चिह्नित करें',
    bulkDelete: 'चयनित हटाएं', bulkExport: 'चयनित एक्सपोर्ट करें', healthScore: 'हेल्थ स्कोर',
    leadScore: 'लीड स्कोर', selectAll: 'सभी चुनें',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('cms_lang') || 'en');

  const setLanguage = (l) => {
    setLang(l);
    localStorage.setItem('cms_lang', l);
  };

  const t = useMemo(() => (key) => DICTIONARY[lang]?.[key] ?? DICTIONARY.en[key], [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useI18n = () => useContext(LanguageContext);
