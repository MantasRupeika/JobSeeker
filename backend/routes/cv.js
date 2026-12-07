const express = require('express');
const db = require('../db/database');
const authMiddleware = require('../middleware/auth');
const { validateCvInput } = require('../validation/cv');

const router = express.Router();

function toCv(cv) {
  return {
    id: cv.id,
    user_id: cv.user_id,
    name: cv.name,
    email: cv.email,
    phone: cv.phone,
    experience: cv.experience ? JSON.parse(cv.experience) : null,
    education: cv.education ? JSON.parse(cv.education) : null,
    skills: cv.skills ? JSON.parse(cv.skills) : null,
    created_at: cv.created_at,
  };
}

router.get('/', authMiddleware, (req, res) => {
  try {
    const rows = db
      .prepare('SELECT * FROM cvs WHERE user_id = ? ORDER BY datetime(created_at) DESC, id DESC')
      .all(req.user.id);

    const result = rows.map((cv) => ({
      ...toCv(cv),
      updated_at: cv.updated_at,
    }));

    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverio klaida' });
  }
});

router.post('/', authMiddleware, (req, res) => {
  try {
    const { name, email, phone, experience, education, skills } = req.body;

    const errors = validateCvInput({ name, email, phone, experience, education, skills });
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const experienceStr = experience != null ? JSON.stringify(experience) : null;
    const educationStr = education != null ? JSON.stringify(education) : null;
    const skillsStr = skills != null ? JSON.stringify(skills) : null;

    const result = db.prepare(`
      INSERT INTO cvs (user_id, name, email, phone, experience, education, skills)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      name.trim(),
      email || null,
      phone || null,
      experienceStr,
      educationStr,
      skillsStr
    );

    const cv = db.prepare('SELECT * FROM cvs WHERE id = ?').get(result.lastInsertRowid);

    return res.status(201).json(toCv(cv));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverio klaida' });
  }
});

router.put('/:id', authMiddleware, (req, res) => {
  try {
    const cvId = parseInt(req.params.id, 10);
    if (isNaN(cvId)) {
      return res.status(400).json({ error: 'Neteisingas CV id' });
    }

    const { name, email, phone, experience, education, skills } = req.body;

    const errors = validateCvInput({ name, email, phone, experience, education, skills });
    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const cv = db.prepare('SELECT * FROM cvs WHERE id = ?').get(cvId);
    if (!cv) {
      return res.status(404).json({ error: 'CV nerastas' });
    }

    if (cv.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Neturite teisės redaguoti šio CV' });
    }

    const experienceStr = experience != null ? JSON.stringify(experience) : null;
    const educationStr = education != null ? JSON.stringify(education) : null;
    const skillsStr = skills != null ? JSON.stringify(skills) : null;

    db.prepare(`
      UPDATE cvs SET name = ?, email = ?, phone = ?, experience = ?, education = ?, skills = ?
      WHERE id = ?
    `).run(name.trim(), email || null, phone || null, experienceStr, educationStr, skillsStr, cvId);

    const updated = db.prepare('SELECT * FROM cvs WHERE id = ?').get(cvId);

    return res.status(200).json(toCv(updated));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverio klaida' });
  }
});

router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const cvId = parseInt(req.params.id, 10);
    if (isNaN(cvId)) {
      return res.status(400).json({ error: 'Neteisingas CV id' });
    }

    const cv = db.prepare('SELECT * FROM cvs WHERE id = ?').get(cvId);
    if (!cv) {
      return res.status(404).json({ error: 'CV nerastas' });
    }

    if (cv.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Neturite teisės ištrinti šio CV' });
    }

    db.prepare('DELETE FROM cvs WHERE id = ?').run(cvId);

    return res.status(200).json({ message: 'CV ištrintas' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Serverio klaida' });
  }
});

module.exports = router;
