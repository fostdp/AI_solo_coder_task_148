const express = require('express');
const db = require('../database');
const interactionChecker = require('../interactionChecker');
const router = express.Router();

router.get('/', (req, res) => {
  try {
    const medications = db.prepare(`
      SELECT m.*, mem.name as member_name
      FROM medications m
      JOIN members mem ON m.member_id = mem.id
      ORDER BY m.created_at DESC
    `).all();
    res.json(medications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/member/:memberId', (req, res) => {
  try {
    const { memberId } = req.params;
    const medications = db.prepare(`
      SELECT m.*, mem.name as member_name
      FROM medications m
      JOIN members mem ON m.member_id = mem.id
      WHERE m.member_id = ?
      ORDER BY m.created_at DESC
    `).all(memberId);
    res.json(medications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/interactions/:memberId', (req, res) => {
  try {
    const { memberId } = req.params;
    const warnings = interactionChecker.checkMemberInteractions(memberId);
    res.json(warnings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/ingredients', (req, res) => {
  try {
    const ingredients = interactionChecker.getIngredientList();
    res.json(ingredients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/check-interaction', (req, res) => {
  try {
    const { member_id, name, generic_name, ingredients, exclude_id } = req.body;
    
    const newMed = {
      name: name || '',
      generic_name: generic_name || '',
      ingredients: ingredients || ''
    };
    
    const warnings = interactionChecker.checkNewMedicationInteraction(
      member_id, 
      newMed,
      exclude_id
    );
    
    const aliasInfo = interactionChecker.getAliasForMedication(name || '');
    
    res.json({
      warnings,
      alias_info: aliasInfo
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', (req, res) => {
  try {
    const {
      member_id, name, generic_name, ingredients, dosage, frequency, 
      times_per_day, specific_times, start_date, end_date, notes, skip_warning
    } = req.body;
    
    if (!member_id || !name || !dosage || !frequency || !start_date) {
      return res.status(400).json({ error: '缺少必要字段' });
    }
    
    const aliasInfo = interactionChecker.getAliasForMedication(name);
    
    let finalGeneric = generic_name;
    let finalIngredients = ingredients;
    
    if (aliasInfo && !generic_name) {
      finalGeneric = aliasInfo.generic_name;
      finalIngredients = ingredients || aliasInfo.aliases.join(',');
    }
    
    const newMed = {
      name,
      generic_name: finalGeneric,
      ingredients: finalIngredients
    };
    
    const warnings = interactionChecker.checkNewMedicationInteraction(
      member_id, 
      newMed
    );
    
    if (warnings.length > 0 && !skip_warning) {
      const criticalWarnings = warnings.filter(w => w.severity === 'critical' || w.severity === 'high');
      
      if (criticalWarnings.length > 0) {
        return res.status(200).json({
          warning: '检测到潜在的药物相互作用',
          warnings: criticalWarnings,
          requires_confirmation: true
        });
      }
    }
    
    const result = db.prepare(`
      INSERT INTO medications 
      (member_id, name, generic_name, ingredients, dosage, frequency, 
      times_per_day, specific_times, start_date, end_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      member_id, name, finalGeneric || null, finalIngredients || null, dosage, frequency,
      times_per_day || 1, specific_times || null,
      start_date, end_date || null, notes || null
    );
    
    res.status(201).json({
      id: result.lastInsertRowid,
      ...req.body,
      warnings_added: warnings.length > 0 ? warnings : undefined
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const {
      member_id, name, generic_name, ingredients, dosage, frequency,
      times_per_day, specific_times, start_date, end_date, notes
    } = req.body;
    const { id } = req.params;
    
    const aliasInfo = interactionChecker.getAliasForMedication(name);
    
    let finalGeneric = generic_name;
    let finalIngredients = ingredients;
    
    if (aliasInfo && !generic_name) {
      finalGeneric = aliasInfo.generic_name;
      finalIngredients = ingredients || aliasInfo.aliases.join(',');
    }
    
    db.prepare(`
      UPDATE medications SET
        member_id = ?, name = ?, generic_name = ?, ingredients = ?, 
        dosage = ?, frequency = ?, 
        times_per_day = ?, specific_times = ?, start_date = ?, 
        end_date = ?, notes = ?
      WHERE id = ?
    `).run(
      member_id, name, finalGeneric || null, finalIngredients || null,
      dosage, frequency,
      times_per_day || 1, specific_times || null,
      start_date, end_date || null, notes || null,
      id
    );
    
    res.json({ message: '更新成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM medications WHERE id = ?').run(id);
    res.json({ message: '删除成功' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
