'use strict';
// GST and Income-tax notice catalogue + the tracking steps ("movements").
// Reply days are typical defaults only; the date printed on the notice always wins
// and the user can change the due date.

const STAGES = {
  1: 'Received',
  2: 'Waiting on client',
  3: 'Reply in preparation',
  4: 'Reply filed',
  5: 'Hearing',
  6: 'Order received',
  7: 'Appeal / rectification',
  8: 'Closed',
};
const OPEN = [1, 2, 3, 4, 5, 6, 7];

// code, name, section, reply (form / action), days (default time to reply), group
const TYPES = {
  gst: [
    { code: 'ASMT-10', name: 'Scrutiny of return – discrepancies', section: 'Sec 61', reply: 'ASMT-11', days: 30, group: 'Scrutiny & assessment' },
    { code: 'ASMT-14', name: 'Best judgement assessment (unregistered person)', section: 'Sec 63', reply: 'Reply', days: 15, group: 'Scrutiny & assessment' },
    { code: 'ADT-01', name: 'Audit by tax authorities', section: 'Sec 65', reply: 'Produce records', days: 15, group: 'Scrutiny & assessment' },
    { code: 'DRC-01A', name: 'Intimation before show cause notice', section: 'Sec 73 / 74 · Rule 142(1A)', reply: 'DRC-01A Part B', days: 30, group: 'Demand' },
    { code: 'DRC-01', name: 'Show cause notice – tax demand', section: 'Sec 73 / 74 / 74A', reply: 'DRC-06', days: 30, group: 'Demand' },
    { code: 'DRC-01B', name: 'Liability mismatch: GSTR-1 vs GSTR-3B', section: 'Rule 88C', reply: 'DRC-01B Part B', days: 7, group: 'Demand' },
    { code: 'DRC-01C', name: 'ITC mismatch: GSTR-2B vs GSTR-3B', section: 'Rule 88D', reply: 'DRC-01C Part B', days: 7, group: 'Demand' },
    { code: 'DRC-07', name: 'Summary of demand order', section: 'Sec 73 / 74 · Rule 142(5)', reply: 'Appeal APL-01', days: 90, group: 'Demand' },
    { code: 'DRC-09/13', name: 'Recovery proceedings / notice to bank', section: 'Sec 79', reply: 'Reply / pay', days: 7, group: 'Demand' },
    { code: 'GSTR-3A', name: 'Notice to return defaulter', section: 'Sec 46', reply: 'File return', days: 15, group: 'Returns & registration' },
    { code: 'REG-03', name: 'Clarification on registration application', section: 'Rule 9', reply: 'REG-04', days: 7, group: 'Returns & registration' },
    { code: 'REG-17', name: 'Show cause – cancellation of registration', section: 'Sec 29 · Rule 22', reply: 'REG-18', days: 7, group: 'Returns & registration' },
    { code: 'REG-23', name: 'Show cause – rejection of revocation', section: 'Sec 30 · Rule 23', reply: 'REG-24', days: 7, group: 'Returns & registration' },
    { code: 'CMP-05', name: 'Show cause – denial of composition', section: 'Sec 10 · Rule 6', reply: 'CMP-06', days: 15, group: 'Returns & registration' },
    { code: 'RFD-08', name: 'Show cause – rejection of refund', section: 'Sec 54 · Rule 92', reply: 'RFD-09', days: 15, group: 'Refund & others' },
    { code: 'MOV-07', name: 'Detention of goods / e-way bill', section: 'Sec 129', reply: 'Reply / pay', days: 7, group: 'Refund & others' },
    { code: 'GST-OTHER', name: 'Other GST notice / letter', section: '', reply: 'Reply', days: 15, group: 'Refund & others' },
  ],
  it: [
    { code: '143(1)(a)', name: 'Proposed adjustment while processing return', section: 'Sec 143(1)(a)', reply: 'Online response', days: 30, group: 'Return processing' },
    { code: '143(1)', name: 'Intimation – demand / refund after processing', section: 'Sec 143(1)', reply: 'Pay / rectify', days: 30, group: 'Return processing' },
    { code: '139(9)', name: 'Defective return', section: 'Sec 139(9)', reply: 'Corrected return', days: 15, group: 'Return processing' },
    { code: '245', name: 'Refund adjustment against demand', section: 'Sec 245', reply: 'Online response', days: 30, group: 'Return processing' },
    { code: '154', name: 'Rectification of mistake', section: 'Sec 154', reply: 'Reply', days: 15, group: 'Return processing' },
    { code: '142(1)', name: 'Inquiry before assessment', section: 'Sec 142(1)', reply: 'Submission', days: 15, group: 'Assessment' },
    { code: '143(2)', name: 'Scrutiny assessment', section: 'Sec 143(2)', reply: 'Submission', days: 15, group: 'Assessment' },
    { code: '144B-SCN', name: 'Show cause / draft assessment order (faceless)', section: 'Sec 144B / 144', reply: 'Reply', days: 7, group: 'Assessment' },
    { code: '148A', name: 'Show cause before reopening assessment', section: 'Sec 148A', reply: 'Reply', days: 15, group: 'Reassessment & revision' },
    { code: '148', name: 'Reassessment – income escaping assessment', section: 'Sec 148', reply: 'File return', days: 30, group: 'Reassessment & revision' },
    { code: '263', name: 'Revision by Principal Commissioner', section: 'Sec 263', reply: 'Submission', days: 15, group: 'Reassessment & revision' },
    { code: '156', name: 'Demand notice', section: 'Sec 156', reply: 'Pay / appeal', days: 30, group: 'Demand & penalty' },
    { code: '274', name: 'Penalty show cause (e.g. 270A / 271)', section: 'Sec 274', reply: 'Reply', days: 15, group: 'Demand & penalty' },
    { code: '133(6)', name: 'Call for information', section: 'Sec 133(6)', reply: 'Submission', days: 7, group: 'Information & TDS' },
    { code: '131', name: 'Summons', section: 'Sec 131', reply: 'Appear / submit', days: 7, group: 'Information & TDS' },
    { code: 'TDS', name: 'TDS default (200A / 201 / TRACES)', section: 'Sec 200A / 201', reply: 'Correction / pay', days: 30, group: 'Information & TDS' },
    { code: 'IT-OTHER', name: 'Other income tax notice / e-proceeding', section: '', reply: 'Reply', days: 15, group: 'Information & TDS' },
  ],
};

const APPEAL = {
  gst: { label: 'Appeal filed · APL-01', months: 3, hint: 'Appeal to the Appellate Authority within 3 months of the order (APL-01). Rectification under Sec 161 is also possible within 3 months.' },
  it: { label: 'Appeal filed · Form 35 (CIT(A))', days: 30, hint: 'Appeal to CIT(A) in Form 35 within 30 days of the order / demand. Rectification under Sec 154 is also possible.' },
};
const RECTIFY = { gst: 'Rectification sought · Sec 161', it: 'Rectification sought · Sec 154' };

/** What filing the reply means, in words: "file ASMT-11", "file the submission", "pay / rectify". */
function todo(type) {
  const r = type?.reply || 'Reply';
  if (/^[A-Z]{2,4}-\d/.test(r)) return `file ${r}`;
  if (/^(File|Pay|Produce|Appear|Correction|Appeal)/.test(r)) return r.charAt(0).toLowerCase() + r.slice(1);
  return `file the ${r.toLowerCase()}`;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/*
 * Movements ("statuses") that can be recorded on a notice.
 *  stage   new stage (null = unchanged; a non-closed stage on a closed notice reopens it)
 *  due     default next-action date: number = days after the movement, 'ask' = must be entered,
 *          'keep' = unchanged, 'reply' = the reply due date, 'hearing' = the hearing date,
 *          { months } / { days } = a statutory deadline counted from the movement date, null = cleared
 *  ask     extra fields: ref, hearing_date, outcome, demand_amount
 *  tag     what kind of step it is: receive | reply | hearing | order | appeal | close | note
 *  outcome default outcome text (orders / closures)
 *  after   the statuses usually recorded next (shown as quick buttons)
 */

// GST: the firm's own status list, exactly as worded by the firm.
const GST_EVENTS = [
  { code: 'note', label: 'Follow-up / internal note recorded', stage: null, due: 'keep', tag: 'note', next: null, after: [] },
  { code: 'asmt10_recd', label: 'ASMT-10 received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'Prepare and file ASMT-11', after: ['asmt11_filed'] },
  { code: 'asmt11_filed', label: 'ASMT-11 filed', stage: 4, due: 15, ask: ['ref'], tag: 'reply', next: 'Follow up for ASMT-12 / closure', after: ['asmt12_dropped', 'drc01a_recd', 'drc01_recd', 'rem1'] },
  { code: 'asmt12_dropped', label: 'ASMT-12 / scrutiny dropped', stage: 8, due: null, ask: ['ref'], tag: 'close', outcome: 'Dropped / no demand', next: '', after: [] },
  { code: 'drc01a_recd', label: 'DRC-01A received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'File DRC-01A Part B (pay or contest)', after: ['drc01a_b_filed'] },
  { code: 'drc01a_b_filed', label: 'DRC-01A Part B filed', stage: 4, due: 15, ask: ['ref'], tag: 'reply', next: 'Watch for DRC-01 / SCN', after: ['drc01_recd', 'drc05_dropped'] },
  { code: 'drc01_recd', label: 'DRC-01 / SCN received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'File the DRC-06 reply', after: ['drc06_filed', 'rem1', 'adj_hearing'] },
  { code: 'drc06_filed', label: 'DRC-06 filed', stage: 4, due: 15, ask: ['ref'], tag: 'reply', next: 'Follow up; watch for the hearing notice', after: ['adj_hearing', 'order_drc07', 'drc05_dropped'] },
  { code: 'rem1', label: 'Reminder 1 received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'Reply before the reminder deadline', after: ['drc06_filed', 'asmt11_filed', 'rem2'] },
  { code: 'rem2', label: 'Reminder 2 received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'Reply before the reminder deadline', after: ['drc06_filed', 'asmt11_filed', 'rem3'] },
  { code: 'rem3', label: 'Reminder 3 received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'Reply before the reminder deadline', after: ['drc06_filed', 'adj_hearing', 'order_drc07'] },
  { code: 'adj_hearing', label: 'Adjudication hearing posted', stage: 5, due: 'hearing', ask: ['hearing_date'], tag: 'hearing', next: 'Attend the adjudication hearing', after: ['adj_attended'] },
  { code: 'adj_attended', label: 'Adjudication hearing attended', stage: 5, due: 15, tag: 'reply', next: 'Await the order (DRC-07)', after: ['order_drc07', 'drc05_dropped'] },
  { code: 'order_drc07', label: 'Order / DRC-07 communicated', stage: 6, due: { months: 3 }, ask: ['ref', 'outcome', 'demand_amount'], tag: 'order', next: 'Decide: pay, rectify (Sec 161) or file APL-01 within 3 months', after: ['apl01_filed', 'closed'] },
  { code: 'drc05_dropped', label: 'DRC-05 / proceedings dropped', stage: 8, due: null, ask: ['ref'], tag: 'close', outcome: 'Dropped / no demand', next: '', after: [] },
  { code: 'apl01_filed', label: 'APL-01 appeal filed', stage: 7, due: 30, ask: ['ref'], tag: 'appeal', next: 'Await the APL-02 acknowledgement', after: ['apl02_recd'] },
  { code: 'apl02_recd', label: 'APL-02 acknowledgement received', stage: 7, due: 30, ask: ['ref'], tag: 'receive', next: 'Await the appeal hearing', after: ['appeal_hearing'] },
  { code: 'appeal_hearing', label: 'Appeal hearing posted', stage: 7, due: 'hearing', ask: ['hearing_date'], tag: 'hearing', next: 'Attend the appeal hearing', after: ['appeal_attended'] },
  { code: 'appeal_attended', label: 'Appeal submissions filed / hearing attended', stage: 7, due: 30, tag: 'reply', next: 'Await the appeal order (APL-04)', after: ['apl04_unfav', 'apl04_fav'] },
  { code: 'apl04_unfav', label: 'Appeal order / APL-04 unfavourable', stage: 6, due: { months: 3 }, ask: ['ref', 'demand_amount'], tag: 'order', outcome: 'Appeal rejected', next: 'Decide: GSTAT appeal within 3 months, or pay and close', after: ['gstat_filed', 'closed'] },
  { code: 'apl04_fav', label: 'Appeal order / APL-04 favourable', stage: 6, due: 30, ask: ['ref'], tag: 'order', outcome: 'Appeal allowed', next: 'Track relief / refund, then close', after: ['closed'] },
  { code: 'gstat_filed', label: 'GSTAT appeal filed', stage: 7, due: 30, ask: ['ref'], tag: 'appeal', next: 'Await the GSTAT hearing', after: ['gstat_hearing'] },
  { code: 'gstat_hearing', label: 'GSTAT hearing posted', stage: 7, due: 'hearing', ask: ['hearing_date'], tag: 'hearing', next: 'Attend the GSTAT hearing', after: ['gstat_attended'] },
  { code: 'gstat_attended', label: 'GSTAT submissions filed / hearing attended', stage: 7, due: 30, tag: 'reply', next: 'Await the GSTAT order', after: ['gstat_unfav', 'gstat_fav'] },
  { code: 'gstat_unfav', label: 'GSTAT order unfavourable', stage: 6, due: { days: 180 }, ask: ['ref', 'demand_amount'], tag: 'order', outcome: 'GSTAT appeal rejected', next: 'Decide: High Court appeal within 180 days, or pay and close', after: ['hc_filed', 'closed'] },
  { code: 'gstat_fav', label: 'GSTAT order favourable', stage: 6, due: 30, ask: ['ref'], tag: 'order', outcome: 'GSTAT appeal allowed', next: 'Track relief / refund, then close', after: ['closed'] },
  { code: 'hc_filed', label: 'High Court petition / appeal filed', stage: 7, due: 30, ask: ['ref'], tag: 'appeal', next: 'Await the High Court hearing', after: ['hc_hearing'] },
  { code: 'hc_hearing', label: 'High Court hearing posted', stage: 7, due: 'hearing', ask: ['hearing_date'], tag: 'hearing', next: 'Attend the High Court hearing', after: ['hc_attended'] },
  { code: 'hc_attended', label: 'High Court submissions filed / hearing attended', stage: 7, due: 30, tag: 'reply', next: 'Await the High Court order', after: ['hc_order'] },
  { code: 'hc_order', label: 'High Court order received', stage: 6, due: 30, ask: ['ref', 'outcome', 'demand_amount'], tag: 'order', next: 'Record the next step', after: ['remand', 'closed'] },
  { code: 'remand', label: 'Remand ordered', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'Prepare submissions for the remand proceedings', after: ['drc06_filed', 'adj_hearing'] },
  { code: 'closed', label: 'Closed / relief completed', stage: 8, due: null, ask: ['outcome'], tag: 'close', outcome: 'Relief completed', next: '', after: [] },
];
// The GST status a new notice starts with, by notice form.
const GST_START = { 'ASMT-10': 'asmt10_recd', 'DRC-01A': 'drc01a_recd', 'DRC-01': 'drc01_recd' };

function itEvents(type) {
  const reply = type?.reply || 'Reply';
  return [
    { code: 'docs_requested', label: 'Documents requested from client', stage: 2, due: 3, next: 'Follow up with the client for documents', after: ['docs_received'] },
    { code: 'docs_received', label: 'Documents received from client', stage: 3, due: 'reply', next: cap(todo(type)), after: ['reply_filed', 'extension'] },
    { code: 'extension', label: 'Adjournment / extension sought', stage: null, due: 'ask', ask: ['ref'], next: 'Reply by the extended date', after: ['reply_filed'] },
    { code: 'reply_filed', label: `Reply filed · ${reply}`, stage: 4, due: 15, ask: ['ref'], tag: 'reply', next: 'Follow up with the department', after: ['hearing', 'order', 'further_notice'] },
    { code: 'further_notice', label: 'Further notice / query received', stage: 3, due: 'ask', ask: ['ref'], tag: 'receive', next: 'Prepare the reply', after: ['reply_filed', 'extension'] },
    { code: 'hearing', label: 'Personal hearing scheduled', stage: 5, due: 'hearing', ask: ['hearing_date'], tag: 'hearing', next: 'Attend the hearing', after: ['hearing_done'] },
    { code: 'hearing_done', label: 'Hearing attended / written submission', stage: 5, due: 15, tag: 'reply', next: 'Await the order', after: ['order'] },
    { code: 'order', label: 'Order received', stage: 6, due: 'appeal', ask: ['ref', 'outcome', 'demand_amount'], tag: 'order', next: 'Decide: accept and pay, rectify or appeal', after: ['appeal', 'paid', 'rectification', 'closed'] },
    { code: 'paid', label: 'Demand paid', stage: 8, due: null, ask: ['ref'], tag: 'close', outcome: 'Demand paid', next: '', after: [] },
    { code: 'appeal', label: APPEAL.it.label, stage: 7, due: 30, ask: ['ref'], tag: 'appeal', next: 'Track the appeal hearing', after: ['order', 'closed'] },
    { code: 'rectification', label: RECTIFY.it, stage: 7, due: 30, ask: ['ref'], next: 'Follow up on the rectification', after: ['order', 'closed'] },
    { code: 'closed', label: 'Closed · no further action', stage: 8, due: null, ask: ['outcome'], tag: 'close', next: '', after: [] },
    { code: 'reopen', label: 'Reopen', stage: 3, due: 'ask', tag: 'receive', next: 'Prepare the reply', after: ['reply_filed'] },
    { code: 'note', label: 'Note / follow-up call', stage: null, due: 'keep', tag: 'note', next: null, after: [] },
  ];
}

function events(tax, type) {
  return tax === 'gst' ? GST_EVENTS : itEvents(type);
}

/** Code + label of the movement recorded when a notice is created. */
function startEvent(tax, typeCode) {
  const code = tax === 'gst' && GST_START[typeCode];
  const ev = code && GST_EVENTS.find((e) => e.code === code);
  return ev ? { code: ev.code, label: ev.label } : { code: 'received', label: `${typeCode} received` };
}

/** Quick next steps after a movement (or after creation). */
function suggestions(tax, lastCode, stage) {
  const list = events(tax, null);
  const ev = list.find((e) => e.code === lastCode);
  if (ev && ev.after && ev.after.length) return ev.after;
  if (tax === 'gst') return stage === 8 ? ['note'] : ['note', 'closed'];
  return ({ 1: ['docs_requested', 'reply_filed', 'extension'], 2: ['docs_received', 'extension'], 3: ['reply_filed', 'extension'],
    4: ['hearing', 'order', 'further_notice'], 5: ['hearing_done', 'order'], 6: ['appeal', 'paid', 'rectification', 'closed'], 7: ['order', 'closed'], 8: ['reopen'] })[stage] || [];
}

const OUTCOMES = ['Dropped / no demand', 'Accepted (no change)', 'Demand confirmed', 'Demand partly confirmed', 'Appeal allowed', 'Appeal rejected', 'Remanded', 'Registration cancelled', 'Refund rejected', 'Relief completed', 'Other'];

const typeOf = (tax, code) => (TYPES[tax] || []).find((t) => t.code === code) || null;

module.exports = { STAGES, OPEN, TYPES, APPEAL, OUTCOMES, events, typeOf, todo, startEvent, suggestions };
