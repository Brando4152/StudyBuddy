/**
 * Parses raw chapter text into structured blocks for rich rendering.
 * Identifies: major headings, subheadings, callouts, tables, case studies, paragraphs, lists
 */

export function parseChapterContent(rawText) {
  const lines = rawText.split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // Skip empty lines between blocks
    if (!trimmed) { i++; continue }

    // ── FIGURE/DESCRIPTION skip (image captions) ──────────────
    if (trimmed.startsWith('FIGURE ') || trimmed.startsWith('© ') || trimmed.startsWith('Description\n')) {
      i++; continue
    }

    // ── ALL CAPS MAJOR HEADING ────────────────────────────────
    if (
      trimmed === trimmed.toUpperCase() &&
      trimmed.length > 4 &&
      trimmed.length < 100 &&
      /[A-Z]/.test(trimmed) &&
      !trimmed.match(/^[0-9]/) &&
      !trimmed.match(/^TABLE/) &&
      !trimmed.includes('(') &&
      !trimmed.startsWith('SpO') &&
      !trimmed.startsWith('CO2') &&
      !trimmed.startsWith('PaCO')
    ) {
      blocks.push({ type: 'h1', text: trimmed })
      i++; continue
    }

    // ── TABLE ─────────────────────────────────────────────────
    if (trimmed.startsWith('TABLE ')) {
      const tableLines = [trimmed]
      i++
      while (i < lines.length && lines[i].trim() !== '' && !lines[i].trim().startsWith('FIGURE')) {
        tableLines.push(lines[i].trim())
        i++
      }
      blocks.push({ type: 'table', lines: tableLines })
      continue
    }

    // ── YOU ARE THE PROVIDER (case study) ─────────────────────
    if (trimmed === 'YOU are the Provider' || trimmed === 'YOU Are the Provider') {
      const caseLines = []
      i++
      while (i < lines.length) {
        const cl = lines[i].trim()
        if (cl === 'Back to Case' || cl.startsWith('YOU are the Provider') || cl.startsWith('YOU Are the Provider')) break
        if (cl) caseLines.push(cl)
        i++
      }
      if (caseLines.length > 0) {
        blocks.push({ type: 'case_study', lines: caseLines })
      }
      continue
    }

    // ── CALLOUT BOXES ─────────────────────────────────────────
    const calloutTypes = {
      'Words of Wisdom': 'wisdom',
      'Street Smarts': 'street',
      'Safety': 'safety',
      'Note:': 'note',
      'Prep Kit': 'prepkit',
      'Vital Vocabulary': 'vocab',
      'Assessment in Action': 'assessment',
      'Special Populations': 'special',
      'Documentation Tips': 'doc',
    }
    const calloutKey = Object.keys(calloutTypes).find(k => trimmed.startsWith(k))
    if (calloutKey) {
      const calloutLines = []
      i++
      while (i < lines.length && lines[i].trim() !== '') {
        calloutLines.push(lines[i].trim())
        i++
      }
      blocks.push({ type: 'callout', variant: calloutTypes[calloutKey], title: calloutKey, lines: calloutLines })
      continue
    }

    // ── Prep Kit / Vital Vocabulary section ───────────────────
    if (trimmed === 'Prep Kit' || trimmed === 'Vital Vocabulary' || trimmed === 'Assessment in Action') {
      const sectionLines = []
      i++
      while (i < lines.length && lines[i].trim() !== '') {
        sectionLines.push(lines[i].trim())
        i++
      }
      blocks.push({ type: 'callout', variant: trimmed === 'Vital Vocabulary' ? 'vocab' : 'prepkit', title: trimmed, lines: sectionLines })
      continue
    }

    // ── RECORDING TIME / VITAL SIGNS TABLE ────────────────────
    if (trimmed.startsWith('Recording Time:')) {
      const vsLines = [trimmed]
      i++
      while (i < lines.length && lines[i].trim() !== '' && !lines[i].trim().startsWith('YOU are') && !lines[i].trim().startsWith('FIGURE')) {
        vsLines.push(lines[i].trim())
        i++
      }
      blocks.push({ type: 'vitals', lines: vsLines })
      continue
    }

    // ── STEP-BY-STEP / NUMBERED PROCEDURE ────────────────────
    if (trimmed.match(/^Step \d+/i) || trimmed.match(/^\d+\.\s+[A-Z]/)) {
      const steps = [trimmed]
      i++
      while (i < lines.length) {
        const nl = lines[i].trim()
        if (nl.match(/^Step \d+/i) || nl.match(/^\d+\.\s+[A-Z]/)) {
          steps.push(nl)
          i++
        } else if (nl === '') {
          break
        } else {
          steps[steps.length - 1] += ' ' + nl
          i++
        }
      }
      blocks.push({ type: 'steps', lines: steps })
      continue
    }

    // ── SUBHEADING (short line, title case, standalone) ───────
    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : ''
    const prevLine = i > 0 ? lines[i - 1].trim() : ''
    const isSubheading = (
      trimmed.length < 80 &&
      !trimmed.endsWith('.') &&
      !trimmed.endsWith(',') &&
      !trimmed.endsWith(':') &&
      !trimmed.match(/^\d/) &&
      !trimmed.startsWith('(') &&
      !trimmed.startsWith('•') &&
      !trimmed.startsWith('-') &&
      prevLine === '' &&
      (nextLine === '' || nextLine.length > 40) &&
      /^[A-Z]/.test(trimmed) &&
      !trimmed.includes('pp ') &&
      trimmed.split(' ').length <= 10
    )

    if (isSubheading && trimmed.length > 3) {
      blocks.push({ type: 'h2', text: trimmed })
      i++; continue
    }

    // ── BULLET / LIST ─────────────────────────────────────────
    if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.match(/^[a-z]\.\s/)) {
      const items = [trimmed.replace(/^[•\-]\s+/, '').replace(/^[a-z]\.\s+/, '')]
      i++
      while (i < lines.length) {
        const nl = lines[i].trim()
        if (nl.startsWith('• ') || nl.startsWith('- ') || nl.match(/^[a-z]\.\s/)) {
          items.push(nl.replace(/^[•\-]\s+/, '').replace(/^[a-z]\.\s+/, ''))
          i++
        } else if (nl === '') break
        else { items[items.length - 1] += ' ' + nl; i++ }
      }
      blocks.push({ type: 'list', items })
      continue
    }

    // ── KNOWLEDGE/SKILLS OBJECTIVES (list-like) ───────────────
    if (trimmed.match(/^(Define|Name|Describe|Discuss|Explain|List|Identify|Recognize|Demonstrate|Compare|Contrast|Summarize)/)) {
      const objectives = [trimmed]
      i++
      while (i < lines.length) {
        const nl = lines[i].trim()
        if (nl.match(/^(Define|Name|Describe|Discuss|Explain|List|Identify|Recognize|Demonstrate|Compare|Contrast|Summarize)/)) {
          objectives.push(nl)
          i++
        } else if (nl === '') break
        else { objectives[objectives.length - 1] += ' ' + nl; i++ }
      }
      blocks.push({ type: 'objectives', items: objectives })
      continue
    }

    // ── PARAGRAPH ─────────────────────────────────────────────
    const paraLines = [trimmed]
    i++
    while (i < lines.length) {
      const nl = lines[i].trim()
      if (nl === '') break
      // Stop if next line looks like a heading
      if (nl === nl.toUpperCase() && nl.length > 4 && /[A-Z]/.test(nl)) break
      if (nl.startsWith('TABLE ') || nl.startsWith('FIGURE ') || nl === 'YOU are the Provider') break
      paraLines.push(nl)
      i++
    }
    const para = paraLines.join(' ')
    if (para.length > 10) {
      blocks.push({ type: 'paragraph', text: para })
    }
  }

  return blocks
}

/**
 * Extract a table of contents (h1 + h2 headings) from parsed blocks
 */
export function extractTOC(blocks) {
  return blocks
    .filter(b => b.type === 'h1' || b.type === 'h2')
    .map((b, i) => ({ id: `section-${i}`, text: b.text, level: b.type }))
}
