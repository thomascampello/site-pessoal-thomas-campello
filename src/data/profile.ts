import type { LocalizedText, ProductivityMetrics } from '@/lib/types';

export interface ProfileLink {
  id: string;
  label: string;
  sublabel?: LocalizedText;
  url: string;
}

export const PROFILE = {
  fullName: 'Thomas Moreira Campello',
  shortName: 'Thomas Campello',
  photoUrl: '/images/thomas-moreira-campello-lattes.png',
  email: 'thomas.campello@coppe.ufrj.br',
  currentCourseCode: 'COE766',
  researchGateUrl: 'https://www.researchgate.net/profile/Thomas-Campello-3',
  productivityMetrics: {
    scholarCitations: 89,
    scholarSince2021: 70,
    hIndex: 6,
    i10Index: 6,
    openAlexWorks: 13,
    openAlexCitations: 73,
    updatedLabel: 'dez/2026',
  } satisfies ProductivityMetrics,
  roleLine: {
    pt: 'Professor · Sistemas de Energia Elétrica · COPPE/UFRJ',
    en: 'Professor · Power Systems · COPPE/UFRJ',
    zh: '教授 · 电力系统 · COPPE/UFRJ',
    hi: 'प्रोफ़ेसर · विद्युत शक्ति प्रणाली · COPPE/UFRJ',
    es: 'Profesor · Sistemas de Energía Eléctrica · COPPE/UFRJ',
    ar: 'أستاذ · نظم الطاقة الكهربائية · COPPE/UFRJ',
    fr: 'Professeur · Systèmes d’énergie électrique · COPPE/UFRJ',
  } satisfies LocalizedText,
  homeBio: [
    {
      pt: 'Sou professor do Programa de Engenharia Elétrica da COPPE/UFRJ. Sou doutor (2025) e mestre (2018) em Engenharia Elétrica pela COPPE/UFRJ e graduado pela Universidade Federal Fluminense (UFF, 2016).',
      en: 'I am a professor in the Electrical Engineering Program at COPPE/UFRJ. I hold a D.Sc. (2025) and an M.Sc. (2018) in Electrical Engineering from COPPE/UFRJ, and a B.Sc. from Fluminense Federal University (UFF, 2016).',
      zh: '我目前担任里约热内卢联邦大学 COPPE 电气工程项目教授。我分别于 2025 年和 2018 年获得 COPPE/UFRJ 电气工程博士与硕士学位，并于 2016 年毕业于弗鲁米嫩塞联邦大学（UFF）。',
      hi: 'मैं COPPE/UFRJ के इलेक्ट्रिकल इंजीनियरिंग कार्यक्रम में प्रोफ़ेसर हूँ। मैंने COPPE/UFRJ से इलेक्ट्रिकल इंजीनियरिंग में पीएचडी (2025) और एम.एससी. (2018) तथा UFF से स्नातक (2016) की उपाधि प्राप्त की है।',
      es: 'Soy profesor del Programa de Ingeniería Eléctrica de la COPPE/UFRJ. Soy doctor (2025) y maestro (2018) en Ingeniería Eléctrica por la COPPE/UFRJ y graduado por la Universidad Federal Fluminense (UFF, 2016).',
      ar: 'أعمل أستاذًا في برنامج الهندسة الكهربائية في COPPE/UFRJ. حصلت على الدكتوراه (2025) والماجستير (2018) في الهندسة الكهربائية من COPPE/UFRJ، والبكالوريوس من جامعة فلومينينسي الفيدرالية (UFF، 2016).',
      fr: 'Je suis professeur au Programme de génie électrique de la COPPE/UFRJ. Je suis titulaire d’un doctorat (2025) et d’un master (2018) de la COPPE/UFRJ, ainsi que d’un diplôme d’ingénieur de l’UFF (2016).',
    },
    {
      pt: 'Minha pesquisa aborda transitórios eletromagnéticos, equivalentes de redes dependentes da frequência, redução de ordem de modelos e computação científica aplicada a sistemas elétricos de potência.',
      en: 'My research focuses on electromagnetic transients, frequency-dependent network equivalents, model order reduction, and scientific computing applied to electrical power systems.',
      zh: '我的研究方向涵盖电磁暂态、频变网络等值模型（FDNE）、模型降阶以及面向电力系统的科学计算。',
      hi: 'मेरा शोध विद्युतचुंबकीय ट्रांजिएंट्स, आवृत्ति-निर्भर नेटवर्क समतुल्यों (FDNE), मॉडल ऑर्डर रिडक्शन और विद्युत शक्ति प्रणालियों में वैज्ञानिक संगणन पर केंद्रित है।',
      es: 'Mi investigación aborda transitorios electromagnéticos, equivalentes de red dependientes de la frecuencia, reducción de orden de modelos y computación científica aplicada a sistemas eléctricos de potencia.',
      ar: 'يركز بحثي على الظواهر الكهرومغناطيسية العابرة، ومكافئات الشبكات المعتمدة على التردد (FDNE)، وتخفيض رتبة النماذج، والحوسبة العلمية المطبقة على نظم الطاقة الكهربائية.',
      fr: 'Mes recherches portent sur les phénomènes transitoires électromagnétiques, les équivalents de réseau dépendants de la fréquence, la réduction d’ordre de modèles et le calcul scientifique appliqué aux réseaux électriques.',
    },
    {
      pt: 'Também atuo no CIGRE-Brasil e no IEEE PES Rio de Janeiro. Neste site compartilho minha trajetória, publicações, projetos e formas de contato.',
      en: 'I also serve in CIGRE-Brasil and IEEE PES Rio de Janeiro. On this site I share my background, publications, projects, and contact details.',
      zh: '我同时在巴西 CIGRE 和 IEEE PES 里约热内卢分会担任职务。本网站分享我的学术经历、论文发表、开源项目与联系方式。',
      hi: 'मैं CIGRE-Brasil और IEEE PES Rio de Janeiro में भी सक्रिय भूमिका निभाता हूँ। इस वेबसाइट पर मैं अपनी यात्रा, प्रकाशन, परियोजनाएँ और संपर्क जानकारी साझा करता हूँ।',
      es: 'También participo en CIGRE-Brasil y en IEEE PES Río de Janeiro. En este sitio comparto mi trayectoria, publicaciones, proyectos y formas de contacto.',
      ar: 'أشارك أيضًا في CIGRE-Brasil وفرع IEEE PES في ريو دي جانيرو. أشارك عبر هذا الموقع مسيرتي العلمية ومنشوراتي ومشاريعي ووسائل التواصل.',
      fr: 'Je m’investis également au sein de CIGRE-Brasil et de l’IEEE PES Rio de Janeiro. Ce site rassemble mon parcours, mes publications, mes projets et mes coordonnées.',
    },
  ] satisfies LocalizedText[],
  profileIntro: {
    pt: 'Professor do Magistério Superior no Programa de Engenharia Elétrica da COPPE/UFRJ, na setorização de Sistemas de Energia Elétrica.',
    en: 'Professor in the Electrical Engineering Program at COPPE/UFRJ, working in Electrical Power Systems.',
    zh: '里约热内卢联邦大学 COPPE 电气工程项目教授，研究方向为电力系统。',
    hi: 'COPPE/UFRJ के इलेक्ट्रिकल इंजीनियरिंग कार्यक्रम में विद्युत शक्ति प्रणाली क्षेत्र के प्रोफ़ेसर।',
    es: 'Profesor del Programa de Ingeniería Eléctrica de la COPPE/UFRJ, en el área de Sistemas de Energía Eléctrica.',
    ar: 'أستاذ في برنامج الهندسة الكهربائية في COPPE/UFRJ في تخصص نظم الطاقة الكهربائية.',
    fr: 'Professeur au Programme de génie électrique de la COPPE/UFRJ, spécialisé en systèmes d’énergie électrique.',
  } satisfies LocalizedText,
  profileBody: {
    pt: 'Atuei como docente efetivo no CEFET/RJ (Campus Maracanã) e colaborei com o CEPEL na equipe do software HarmZs. Coordeno o Comitê de Estudos CE-B4 do CIGRE-Brasil (Elos de Corrente Contínua e Eletrônica de Potência) e presido o Capítulo Profissional IEEE PES da Seção Rio de Janeiro.',
    en: 'I previously served as a tenured professor at CEFET/RJ (Maracanã Campus) and collaborated with CEPEL on the HarmZs software team. I coordinate CIGRE-Brasil Study Committee CE-B4 (DC Systems and Power Electronics) and chair the IEEE PES Rio de Janeiro Professional Chapter.',
    zh: '我曾任 CEFET/RJ（马拉卡纳校区）全职教授，并与 CEPEL 合作参与 HarmZs 软件研发。目前担任巴西 CIGRE CE-B4 研究委员会（直流输电与电力电子）协调人，并担任 IEEE PES 里约热内卢专业分会主席。',
    hi: 'मैंने पहले CEFET/RJ (Maracanã परिसर) में स्थायी प्रोफ़ेसर के रूप में कार्य किया और CEPEL में HarmZs सॉफ़्टवेयर टीम के साथ सहयोग किया। मैं CIGRE-Brasil अध्ययन समिति CE-B4 का समन्वयक और IEEE PES रियो डी जनेरियो चैप्टर का अध्यक्ष हूँ।',
    es: 'Fui profesor titular en el CEFET/RJ (Campus Maracanã) y colaboré con el CEPEL en el equipo del software HarmZs. Coordino el Comité de Estudios CE-B4 de CIGRE-Brasil (Enlaces de Corriente Continua y Electrónica de Potencia) y presido el Capítulo Profesional IEEE PES de la Sección Río de Janeiro.',
    ar: 'عملت سابقًا أستاذًا دائمًا في CEFET/RJ (حرم ماراكانا) وتعاونت مع مركز CEPEL ضمن فريق تطوير برنامج HarmZs. أتولى تنسيق لجنة الدراسات CE-B4 في CIGRE-Brasil (أنظمة التيار المستمر وإلكترونيات القدرة) ورئاسة فرع IEEE PES ريو دي جانيرو المهني.',
    fr: 'J’ai exercé comme professeur titulaire au CEFET/RJ (campus Maracanã) et collaboré avec le CEPEL au sein de l’équipe du logiciel HarmZs. Je coordonne le Comité d’études CE-B4 de CIGRE-Brasil (liaisons HVDC et électronique de puissance) et préside le chapitre professionnel IEEE PES Rio de Janeiro.',
  } satisfies LocalizedText,
  institutionalCards: [
    {
      id: 'coppe',
      label: 'COPPE/UFRJ',
      sublabel: {
        pt: 'Novos docentes',
        en: 'New faculty',
        zh: '新任教师',
        hi: 'नए संकाय सदस्य',
        es: 'Nuevos docentes',
        ar: 'أعضاء هيئة التدريس',
        fr: 'Nouveaux enseignants',
      },
      url: 'https://coppe.ufrj.br/planeta-coppe/coppe-recebe-oito-novos-docentes/',
    },
    {
      id: 'cigre',
      label: 'CIGRE-Brasil',
      sublabel: {
        pt: 'CE-B4 · HVDC e Eletrônica de Potência',
        en: 'CE-B4 · HVDC & Power Electronics',
        zh: 'CE-B4 · 直流与电力电子',
        hi: 'CE-B4 · HVDC और पावर इलेक्ट्रॉनिक्स',
        es: 'CE-B4 · HVDC y Electrónica de Potencia',
        ar: 'CE-B4 · HVDC وإلكترونيات القدرة',
        fr: 'CE-B4 · HVDC et électronique',
      },
      url: 'https://cigre.org.br/ce-b4-elos-de-corrente-continua-e-eletronica-de-potencia/',
    },
    {
      id: 'ieee',
      label: 'IEEE PES Rio',
      sublabel: {
        pt: 'Capítulo Profissional',
        en: 'Professional Chapter',
        zh: '专业分会',
        hi: 'व्यावसायिक चैप्टर',
        es: 'Capítulo Profesional',
        ar: 'الفرع المهني',
        fr: 'Chapitre professionnel',
      },
      url: 'https://ieee.org.br/rio-de-janeiro/rsr-rsyp/',
    },
  ] satisfies ProfileLink[],
  academicProfiles: [
    { id: 'lattes', label: 'Currículo Lattes', url: 'https://lattes.cnpq.br/4506049431058805' },
    { id: 'scholar', label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=KZRdAxwAAAAJ&hl=pt-BR' },
    { id: 'orcid', label: 'ORCID', url: 'https://orcid.org/0000-0003-1775-2906' },
    { id: 'researchgate', label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Thomas-Campello-3' },
    { id: 'scopus', label: 'Scopus', url: 'https://www.scopus.com/inward/authorDetails.url?authorID=57202048701' },
    { id: 'openalex', label: 'OpenAlex', url: 'https://openalex.org/A5083690816' },
    { id: 'github', label: 'GitHub', url: 'https://github.com/thomascampello' },
  ] satisfies ProfileLink[],
};
