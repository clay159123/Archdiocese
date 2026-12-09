import type { LayPerson } from './clergy/curia';

// The archdiocese's institutions (9c) and the men and women who may lead them. Fictional people. `administration` is
// how well they run the agency (1-10); `finance` is kept for the curia's shared fields.

export type AgencyId = 'schools' | 'charities' | 'cemeteries' | 'health';

export const AGENCIES: { id: AgencyId; label: string; director: string; about: string }[] = [
  { id: 'schools', label: 'Catholic Schools', director: 'Superintendent of Catholic Schools', about: 'The parish schools: their enrollment, tuition, and Catholic identity. You recognize a school as Catholic (c. 803) and approve those who teach religion (c. 805).' },
  { id: 'charities', label: 'Catholic Charities', director: 'Executive Director of Catholic Charities', about: 'The Church’s own work of charity, which belongs to the bishop’s ministry (Intima Ecclesiae natura, 2012): food, shelter, refugees, counseling.' },
  { id: 'cemeteries', label: 'Catholic Cemeteries', director: 'Director of Cemeteries', about: 'Sacred ground for the faithful departed (c. 1240), kept for ever by a perpetual-care fund. Ashes are laid to rest in a sacred place, not scattered or kept at home (Ad resurgendum cum Christo, 2016).' },
  { id: 'health', label: 'Catholic Health Care', director: 'Delegate for Health Care', about: 'The Catholic hospital system, a separate corporation the archdiocese sponsors. You see that it keeps the Ethical and Religious Directives for Catholic Health Care Services (USCCB, 6th ed., 2018).' },
];

export const DIRECTORS: Record<AgencyId, (LayPerson & { starting?: boolean })[]> = {
  schools: [
    { id: 'sd-morrison', name: 'Dr. Helen Morrison', credentials: 'EdD', administration: 8, finance: 6, salary: 2_100, about: 'Thirty years in Catholic schools, the last ten as a principal.', starting: true },
    { id: 'sd-fernandez', name: 'Sr. Teresa Fernández, OP', credentials: 'MEd', administration: 7, finance: 5, salary: 900, about: 'A Dominican teaching sister; her community receives a stipend.', sister: true },
    { id: 'sd-wright', name: 'Daniel Wright', credentials: 'MBA, MEd', administration: 6, finance: 8, salary: 2_400, about: 'Turned around a failing charter network; new to Catholic schools.' },
  ],
  charities: [
    { id: 'cc-obrien', name: 'Maureen O’Brien', credentials: 'MSW', administration: 8, finance: 6, salary: 2_000, about: 'Ran the refugee program for fifteen years.', starting: true },
    { id: 'cc-washington', name: 'Marcus Washington', credentials: 'MPA', administration: 7, finance: 7, salary: 2_200, about: 'Former city housing director; knows every grant officer by name.' },
    { id: 'cc-lam', name: 'Deacon Peter Lam', credentials: 'MSW', administration: 6, finance: 5, salary: 1_400, about: 'A permanent deacon from another diocese; works for a modest salary.' },
  ],
  cemeteries: [
    { id: 'cm-gallagher', name: 'Thomas Gallagher', credentials: 'MBA', administration: 7, finance: 8, salary: 1_800, about: 'Third generation of a funeral-home family.', starting: true },
    { id: 'cm-nguyen', name: 'Linh Nguyen', credentials: 'CPA', administration: 8, finance: 9, salary: 2_000, about: 'Audited the perpetual-care funds of three dioceses.' },
    { id: 'cm-rossi', name: 'Anthony Rossi', credentials: '', administration: 5, finance: 5, salary: 1_100, about: 'Has worked the grounds since he was nineteen; everyone trusts him.' },
  ],
  health: [
    { id: 'hc-patel', name: 'Dr. Anjali Patel', credentials: 'MD, PhD (bioethics)', administration: 8, finance: 6, salary: 1_600, about: 'Physician and ethicist; a convert who knows the Directives by heart.', starting: true },
    { id: 'hc-kerr', name: 'John Kerr', credentials: 'JD', administration: 6, finance: 7, salary: 1_500, about: 'Health-care lawyer; good at contracts, less at moral theology.' },
    { id: 'hc-ambrose', name: 'Sr. Mary Ambrose, RSM', credentials: 'RN, MA', administration: 7, finance: 5, salary: 700, about: 'A Sister of Mercy whose order founded the hospital.', sister: true },
  ],
};

export interface SchoolDef { capacity: number; enrollment: number }

/** The parish schools a see begins with, by parish. */
export const STARTING_SCHOOLS: Record<string, SchoolDef> = {
  cathedral: { capacity: 400, enrollment: 300 },
  'st-joseph': { capacity: 300, enrollment: 215 },
  'ol-guadalupe': { capacity: 350, enrollment: 310 },
  'st-therese': { capacity: 220, enrollment: 105 },
};
