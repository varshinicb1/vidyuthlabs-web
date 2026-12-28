import { LINKEDIN, whatsappLink } from '../../config';
import founderImg from '../../assets/varshini.webp';
import manjunathaImg from '../../assets/manjunatha.webp';
import rishithejImg from '../../assets/rishithej.webp';

interface TeamMember {
  name: string;
  role: string;
  bio: string;
  tags: string[];
  img: string;
  linkedin: string;
  whatsapp?: string;
}

const TEAM: TeamMember[] = [
  {
    name: 'Varshini CB',
    role: 'Founder & CEO',
    bio: 'Leads VidyuthLabs and the AnalyteX and NanoX programme, from hardware design through to market. Electrical Engineering, RV College of Engineering (RVCE), Bengaluru.',
    tags: ['Hardware Design', 'Embedded Systems', 'Materials Science'],
    img: founderImg,
    linkedin: LINKEDIN.varshini,
    whatsapp: whatsappLink("Hi Varshini, I'm interested in VidyuthLabs and would like to talk."),
  },
  {
    name: 'Rishithej Bollam',
    role: 'Director & Co-Founder',
    bio: 'Managing Director of ML Dynamic Solutions and a director across deep-tech ventures in AI, sensing and capital. MSc in Entrepreneurship and Innovation Management, University of Leicester.',
    tags: ['Strategy', 'Corporate Governance', 'Partnerships'],
    img: rishithejImg,
    linkedin: LINKEDIN.rishithej,
  },
  {
    name: 'Dr. Manjunatha C',
    role: 'Chief Scientific Advisor',
    bio: 'Associate Professor at RVCE, Department of Chemistry. 23 Years of Teaching and 18 Years of Research experience in inorganic nanomaterials.',
    tags: ['M.Sc., Ph.D', 'Associate Professor', 'Inorganic Nanomaterials'],
    img: manjunathaImg,
    linkedin: LINKEDIN.manjunatha,
  },
];

const ICON = 'glass grid h-11 w-11 place-items-center rounded-full text-white transition-colors hover:bg-white/20';

export function Team() {
  return (
    <section id="team" aria-labelledby="team-heading" className="section">
      <h2 id="team-heading" className="headline">The people behind it.</h2>
      <ul className="mt-12 grid gap-5 lg:grid-cols-3">
        {TEAM.map((member) => (
          <li key={member.name} className="card flex flex-col p-7 sm:max-lg:flex-row sm:max-lg:gap-7">
            <img
              src={member.img}
              alt={member.name}
              width={256}
              height={256}
              loading="lazy"
              decoding="async"
              className="h-28 w-28 shrink-0 rounded-full object-cover"
            />
            <div className="mt-6 flex grow flex-col sm:max-lg:mt-0">
              <h3 className="text-2xl font-semibold tracking-tight">{member.name}</h3>
              <p className="mt-1 font-medium text-gold-400">{member.role}</p>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">{member.bio}</p>
              <p className="mt-3 mb-6 text-sm text-dim">{member.tags.join(' · ')}</p>
              <div className="mt-auto flex gap-2.5">
                <a href={member.linkedin} target="_blank" rel="noreferrer" aria-label={`${member.name} on LinkedIn`} className={ICON}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
                </a>
                {member.whatsapp && (
                  <a href={member.whatsapp} target="_blank" rel="noreferrer" aria-label={`Message ${member.name} on WhatsApp`} className={ICON}>
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.885 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0 5.463 0 .104 5.334.101 11.892c0 2.096.549 4.14 1.595 5.945L0 24l6.335-1.652a12.062 12.062 0 005.71 1.447h.006c6.585 0 11.946-5.336 11.949-11.896 0-3.176-1.24-6.165-3.495-8.411"/></svg>
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
