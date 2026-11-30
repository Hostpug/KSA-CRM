'use strict';
const express = require('express');
const db = require('../db');
const { STAGES } = require('../workflow');
const auth = require('../auth');

const router = express.Router();
const TODAY_IST = 'DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)';

router.get('/', async (req, res) => {
  const me = req.user.id;
  const [counts, tasks, notices] = await Promise.all([
    db.one(
      `SELECT
         (SELECT COUNT(*) FROM engagements WHERE stage IN (0,1)) AS leads,
         (SELECT COUNT(*) FROM engagements WHERE stage BETWEEN 2 AND 7) AS active,
         (SELECT COUNT(*) FROM engagements WHERE stage BETWEEN 3 AND 7 AND due_date IS NOT NULL AND due_date < ${TODAY_IST}) AS overdue,
         (SELECT COUNT(*) FROM engagements WHERE stage = 8) AS delivered,
         (SELECT COUNT(*) FROM clients WHERE active = 1) AS clients`
    ),
    // My tasks: assigned to me (stages 3–7) or waiting for my review.
    db.q(
      `SELECT g.id, g.stage, g.service, g.so_no, g.due_date, COALESCE(c.name, g.prospect_name) AS client_name,
              (g.due_date IS NOT NULL AND g.due_date < ${TODAY_IST}) AS overdue,
              DATEDIFF(g.due_date, ${TODAY_IST}) AS days_left,
              (g.stage = 7 AND g.reviewer_id = ? AND (g.assigned_to IS NULL OR g.assigned_to <> ?)) AS review
         FROM engagements g LEFT JOIN clients c ON c.id = g.client_id
        WHERE (g.stage BETWEEN 3 AND 7 AND g.assigned_to = ?) OR (g.stage = 7 AND g.reviewer_id = ?)`,
      [me, me, me, me]
    ),
    // My notices: open notices assigned to me.
    db.q(
      `SELECT n.id, n.tax, n.type_code, n.subject, n.stage, n.status_label, n.next_due, n.internal_due, c.name AS client_name,
              (n.next_due IS NOT NULL AND n.next_due < ${TODAY_IST}) AS overdue,
              DATEDIFF(n.next_due, ${TODAY_IST}) AS days_left
         FROM notices n JOIN clients c ON c.id = n.client_id
        WHERE n.stage < 8 AND n.assigned_to = ?`,
      [me]
    ),
  ]);
  const n = (v) => Number(v || 0);
  const days = (v) => (v === null || v === undefined ? null : Number(v));
  const myWork = [
    ...tasks.map((t) => ({
      kind: 'task', id: t.id, ref: t.so_no, client: t.client_name, title: t.service, status: STAGES[t.stage], stage: Number(t.stage),
      due: t.due_date, overdue: !!Number(t.overdue), days_left: days(t.days_left), review: !!Number(t.review),
    })),
    ...notices.map((x) => ({
      kind: 'notice', id: x.id, ref: x.type_code, tax: x.tax, client: x.client_name, title: x.subject, status: x.status_label, stage: Number(x.stage),
      due: x.next_due, internal_due: x.internal_due, overdue: !!Number(x.overdue), days_left: days(x.days_left),
    })),
  ].sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || String(a.due || '').localeCompare(String(b.due || '')));
  res.json({
    counts: { leads: n(counts.leads), active: n(counts.active), overdue: n(counts.overdue), delivered: n(counts.delivered), clients: n(counts.clients) },
    myWork,
  });
});

// Overdue invoices (Owner / Admin). Invoices come from Zoho Books via the sync (settings.zoho_last_sync).
// Unpaid = balance > 0 and not draft / void. Overdue = unpaid and past the due date.
router.get('/billing', auth.requireRole('owner', 'admin'), async (req, res) => {
  const sync = await db.one("SELECT v FROM settings WHERE k = 'zoho_last_sync'");
  if (!sync || !sync.v) return res.json({ connected: false });
  const UNPAID = "i.balance > 0 AND i.status NOT IN ('draft', 'void', 'paid')";
  const [tot, aging, items] = await Promise.all([
    db.one(`SELECT
        COALESCE(SUM(i.balance), 0) AS outstanding, COUNT(*) AS unpaid,
        COALESCE(SUM(CASE WHEN i.due_date < ${TODAY_IST} THEN i.balance END), 0) AS overdue,
        SUM(i.due_date < ${TODAY_IST}) AS overdue_count,
        COUNT(DISTINCT CASE WHEN i.due_date < ${TODAY_IST} THEN COALESCE(i.client_id, i.customer_name) END) AS overdue_clients
      FROM invoices i WHERE ${UNPAID}`),
    db.one(`SELECT
        COALESCE(SUM(CASE WHEN DATEDIFF(${TODAY_IST}, i.due_date) BETWEEN 1 AND 30 THEN i.balance END), 0) AS d30,
        COALESCE(SUM(CASE WHEN DATEDIFF(${TODAY_IST}, i.due_date) BETWEEN 31 AND 60 THEN i.balance END), 0) AS d60,
        COALESCE(SUM(CASE WHEN DATEDIFF(${TODAY_IST}, i.due_date) BETWEEN 61 AND 90 THEN i.balance END), 0) AS d90,
        COALESCE(SUM(CASE WHEN DATEDIFF(${TODAY_IST}, i.due_date) > 90 THEN i.balance END), 0) AS older
      FROM invoices i WHERE ${UNPAID} AND i.due_date < ${TODAY_IST}`),
    db.q(`SELECT i.id, i.invoice_number, i.reference, i.invoice_date, i.due_date, i.total, i.balance, i.status,
        i.client_id, i.engagement_id, COALESCE(c.name, i.customer_name) AS client_name, c.mobile AS client_mobile,
        DATEDIFF(${TODAY_IST}, i.due_date) AS days_overdue
      FROM invoices i LEFT JOIN clients c ON c.id = i.client_id
      WHERE ${UNPAID} AND i.due_date < ${TODAY_IST}
      ORDER BY days_overdue DESC, i.balance DESC LIMIT 25`),
  ]);
  const m = (v) => Number(v || 0).toFixed(2);
  res.json({
    connected: true,
    last_sync: sync.v,
    outstanding: m(tot.outstanding), unpaid: Number(tot.unpaid || 0),
    overdue: m(tot.overdue), overdue_count: Number(tot.overdue_count || 0), overdue_clients: Number(tot.overdue_clients || 0),
    aging: { d30: m(aging.d30), d60: m(aging.d60), d90: m(aging.d90), older: m(aging.older) },
    items: items.map((r) => ({ ...r, total: m(r.total), balance: m(r.balance), days_overdue: Number(r.days_overdue) })),
  });
});

// Team at work: every open task and notice, grouped by the person working on it (Owner / Admin only).
router.get('/team', auth.requireRole('owner', 'admin'), async (req, res) => {
  const [people, tasks, notices] = await Promise.all([
    db.q("SELECT id, name, designation, role FROM employees WHERE active = 1 ORDER BY FIELD(role,'owner','admin','staff'), name"),
    db.q(
      `SELECT g.id, g.so_no, g.service, g.category, g.stage, g.due_date, g.assigned_to, g.reviewer_id,
              COALESCE(c.name, g.prospect_name) AS client_name,
              (g.due_date IS NOT NULL AND g.due_date < ${TODAY_IST}) AS overdue,
              DATEDIFF(g.due_date, ${TODAY_IST}) AS days_left
         FROM engagements g LEFT JOIN clients c ON c.id = g.client_id
        WHERE g.stage BETWEEN 3 AND 7`
    ),
    db.q(
      `SELECT n.id, n.tax, n.type_code, n.subject, n.stage, n.status_label, n.next_due, n.internal_due, n.assigned_to, n.reviewer_id,
              c.name AS client_name,
              (n.next_due IS NOT NULL AND n.next_due < ${TODAY_IST}) AS overdue,
              DATEDIFF(n.next_due, ${TODAY_IST}) AS days_left
         FROM notices n JOIN clients c ON c.id = n.client_id
        WHERE n.stage < 8`
    ),
  ]);
  const items = [
    ...tasks.map((t) => ({
      kind: 'task', id: t.id, ref: t.so_no, client: t.client_name, title: t.service, category: t.category,
      status: STAGES[t.stage], stage: Number(t.stage), due: t.due_date, overdue: !!Number(t.overdue),
      days_left: t.days_left === null ? null : Number(t.days_left), assigned_to: t.assigned_to, reviewer_id: t.reviewer_id,
    })),
    ...notices.map((n) => ({
      kind: 'notice', id: n.id, ref: n.type_code, tax: n.tax, client: n.client_name, title: n.subject,
      status: n.status_label, stage: Number(n.stage), due: n.next_due, internal_due: n.internal_due, overdue: !!Number(n.overdue),
      days_left: n.days_left === null ? null : Number(n.days_left), assigned_to: n.assigned_to, reviewer_id: n.reviewer_id,
    })),
  ];
  // Soonest first; no due date last.
  items.sort((a, b) => (a.due ? 0 : 1) - (b.due ? 0 : 1) || String(a.due || '').localeCompare(String(b.due || '')));
  const summary = (list) => ({
    tasks: list.filter((x) => x.kind === 'task').length,
    notices: list.filter((x) => x.kind === 'notice').length,
    overdue: list.filter((x) => x.overdue).length,
    week: list.filter((x) => !x.overdue && x.days_left !== null && x.days_left <= 7).length,
  });
  const team = people.map((p) => {
    const mine = items.filter((x) => Number(x.assigned_to) === Number(p.id));
    // Tasks waiting for this person's review (stage 7) are shown with them too.
    const review = items.filter((x) => x.kind === 'task' && x.stage === 7 && Number(x.reviewer_id) === Number(p.id) && Number(x.assigned_to) !== Number(p.id))
      .map((x) => ({ ...x, reviewing: true }));
    const all = [...mine, ...review];
    return { id: p.id, name: p.name, designation: p.designation, role: p.role, items: all, ...summary(all) };
  });
  const unassigned = items.filter((x) => !x.assigned_to);
  res.json({ team, unassigned: { items: unassigned, ...summary(unassigned) } });
});

module.exports = router;
