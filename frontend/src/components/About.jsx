import { Disc3, Flame, Mic2, Music2, Radio } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const BAND_MEMBERS = [
  {
    name: 'Varga Dániel',
    initials: 'VD',
    role: { hu: 'Ének / Scream', en: 'Vocals / Screams' },
    detail: {
      hu: 'Dallamos refrének és nyers breakdown vokálok.',
      en: 'Soaring clean choruses and raw breakdown vocals.'
    },
    icon: Mic2
  },
  {
    name: 'Kovács Bence',
    initials: 'KB',
    role: { hu: 'Szólógitár', en: 'Lead Guitar' },
    detail: {
      hu: 'Atmoszférikus lead témák és ambient rétegek.',
      en: 'Atmospheric lead melodies and ambient soundscapes.'
    },
    icon: Flame
  },
  {
    name: 'Szabó Máté',
    initials: 'SZM',
    role: { hu: 'Ritmusgitár / Programozás', en: 'Rhythm Guitar / Synth' },
    detail: {
      hu: 'Drop F# riffek, szinti-betétek és produkció.',
      en: 'Drop F# riffs, synth layers, and post-production.'
    },
    icon: Radio
  },
  {
    name: 'Tóth Ádám',
    initials: 'TÁ',
    role: { hu: 'Basszusgitár', en: 'Bass Guitar' },
    detail: {
      hu: 'Masszív sub-alapok és modern torzított basszus.',
      en: 'Crushing low-end foundation and modern distorted bass.'
    },
    icon: Music2
  },
  {
    name: 'Horváth Levente',
    initials: 'HL',
    role: { hu: 'Dob', en: 'Drums' },
    detail: {
      hu: 'Precíz dinamika, dupla lábgép és élő metronóm.',
      en: 'Tight dynamics, relentless double-kick, and live click sync.'
    },
    icon: Disc3
  }
];

function About() {
  const { lang, t } = useLanguage();

  return (
    <section id="rolunk" className="section">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">{t('about.eyebrow')}</span>
          <h2 className="section-title">{t('about.title')}</h2>
          <p className="section-description">{t('about.description')}</p>
        </div>

        <div className="members-grid">
          {BAND_MEMBERS.map((member) => {
            const IconComponent = member.icon;
            return (
              <article key={member.name} className="member-card">
                <div className="member-card-top">
                  <div className="member-monogram">{member.initials}</div>
                  <div className="member-icon-badge"><IconComponent size={18} /></div>
                </div>
                <h3 className="member-name">{member.name}</h3>
                <span className="member-role">{member.role[lang] || member.role.hu}</span>
                <p className="member-detail">{member.detail[lang] || member.detail.hu}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default About;