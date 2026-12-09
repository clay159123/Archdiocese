import type { ClericRole } from '../../types';

// What each assignment means, for tooltips and the legend.

export const ROLE_INFO: Record<ClericRole, { name: string; text: string }> = {
  seminary: {
    name: 'Seminary staff',
    text: 'He serves the archdiocese’s own seminary as rector, spiritual director, or professor (c. 239, 253), and not in a parish.',
  },
  pastor: {
    name: 'Pastor',
    text: 'The parish’s own shepherd under the Archbishop (c. 519): he teaches, celebrates the sacraments, and governs the parish, and answers for its goods (c. 532). Only a priest (c. 521). In the United States he serves a six-year term, renewable.',
  },
  rector: {
    name: 'Rector',
    text: 'The priest in charge of the cathedral. Where the cathedral is also a parish, as here, he is canonically its pastor (c. 519), and in the United States he is given the title of rector. (The canons on rectors of churches, c. 556-563, are for churches that are not parishes.)',
  },
  vicar: {
    name: 'Parochial vicar',
    text: 'Often called the associate pastor: a priest who works alongside the pastor and shares his care of the parish under the pastor’s authority (c. 545-552). He has no term; the Archbishop moves him as needed, usually every few years so he gains experience before becoming a pastor.',
  },
  residence: {
    name: 'In residence',
    text: 'A priest who lives in the parish rectory but has no office in the parish: he may work in the chancery or the tribunal, teach, or be between assignments. He helps with Masses and confessions as he can, but the parish is not in his care.',
  },
  deacon: {
    name: 'Deacon',
    text: 'Assists at the altar, proclaims the Gospel and may preach, baptizes, witnesses marriages, leads funerals outside Mass, and serves the poor. He cannot celebrate Mass, hear confessions, or anoint. Permanent deacons may be married; transitional deacons are on the way to the priesthood.',
  },
  none: { name: 'No assignment', text: 'Not assigned to any parish.' },
};
