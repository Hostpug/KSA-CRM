'use strict';
const express = require('express');
const db = require('../db');
const { STAGES } = require('../workflow');
const auth = require('../auth');

const router = express.Router();
const TODAY_IST = 'DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)';

router.get('/', async (req, res) => {
  const manager = req.user.role === 'owner' || req.user.role === 'admin';
  const [counts, myWork, activity] = await Promise.all([
    db.one(
      `SELECT
         (SELECT COUNT(*) FROM engagements WHERE stage IN (0,1)) AS leads,
         (SELECT COUNT(*) FROM engagements WHERE stage BETWEEN 2 AND 7) AS active,
         (SELECT COUNT(*) FROM engagements WHERE stage BETWEEN 3 AND 7 AND due_date IS NOT NULL AND due_date < ${TODAY_IST}) AS overdue,
         (SELECT COUNT(*) FROM engagements WHERE stage = 8) AS delivered,
         (SELECT COUNT(*) FROM clients WHERE active = 1) AS clients`
    ),
    // My work: assigned to me (stages 3–7) or waiting for my review.
    db.q(
      `SELECT g.id, g.stage, g.service, g.so_no, g.due_date, COALESCE(c.name, g.prospect_name) AS display_name,
              (g.due_date IS NOT NULL AND g.due_date < ${TODAY_IST}) AS overdue,
              (g.stage = 7 AND g.reviewer_id = ?) AS review
         FROM engagements g LEFT JOIN clients c ON c.id = g.client_id
        WHERE (g.stage BETWEEN 3 AND 7 AND g.assigned_to = ?) OR (g.stage = 7 AND g.reviewer_id = ?)
        ORDER BY g.due_date IS NULL, g.due_date, g.updated_at DESC
        LIMIT 8`,
      [req.user.id, req.user.id, req.user.id]
    ),
    manager
      ? db.q('SELECT id, at, actor_name, action, summary FROM audit_log WHERE action NOT LIKE ? ORDER BY id DESC LIMIT 8', ['auth.%'])
      : db.q('SELECT id, at, actor_name, action, summary FROM audit_log WHERE actor_id = ? AND action NOT LIKE ? ORDER BY id DESC LIMIT 8', [req.user.id, 'auth.%']),
  ]);
  const n = (v) => Number(v || 0);
  res.json({
    counts: { leads: n(counts.leads), active: n(counts.active), overdue: n(counts.overdue), delivered: n(counts.delivered), clients: n(counts.clients) },
    myWork: myWork.map((w) => ({ ...w, stage: Number(w.stage), stage_label: STAGES[w.stage], overdue: !!Number(w.overdue), review: !!Number(w.review) })),
    activity: activity.map((a) => ({ ...a, id: Number(a.id) })),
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
