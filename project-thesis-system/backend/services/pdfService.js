const PDFDocument = require('pdfkit');

const fmt = (d) => (d ? new Date(d).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : '-');

/** Streams a submission receipt for a COMPLETED project to the response. */
function streamReceipt(res, { project, documents, guide, student, studentUser, department, year }) {
  const receiptNo = `RCPT-${year?.label || 'NA'}-${String(project._id).slice(-8).toUpperCase()}`;
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Submission Receipt ${receiptNo}` } });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${receiptNo}.pdf"`);
  doc.pipe(res);

  doc.fontSize(20).font('Helvetica-Bold').text('Submission Receipt', { align: 'center' });
  doc.moveDown(0.3).fontSize(10).font('Helvetica').fillColor('#555').text(`Project & Thesis Submission System  |  ${receiptNo}`, { align: 'center' });
  doc.moveDown(1.2).fillColor('#000');

  const row = (k, v) => { doc.font('Helvetica-Bold').fontSize(10).text(`${k}: `, { continued: true }).font('Helvetica').text(String(v ?? '-')); };
  row('Title', project.title);
  row('Type / Domain', `${project.type} / ${project.domain}`);
  row('Student', `${studentUser?.name || '-'} (${student?.rollNumber || '-'})`);
  row('Department', department ? `${department.name} (${department.code})` : '-');
  row('Academic year', year?.label);
  row('Guide', guide?.name);
  row('Final status', project.status);
  row('Completed on', fmt(project.completedAt));
  row('Evaluation score', project.evaluationScore !== undefined ? `${project.evaluationScore} / 100` : '-');
  row('Similarity', project.similarity?.percent !== undefined ? `${project.similarity.percent}%` : '-');

  doc.moveDown(1).font('Helvetica-Bold').fontSize(12).text('Submitted documents');
  doc.moveDown(0.3).font('Helvetica').fontSize(9);
  if (!documents.length) doc.text('None');
  documents.forEach((d) => {
    doc.text(`${d.kind} v${d.version}  ${d.originalName}  (${(d.size / 1024).toFixed(1)} KB)`);
    doc.fillColor('#666').text(`SHA-256: ${d.checksum}`).fillColor('#000');
  });

  doc.moveDown(1).font('Helvetica-Bold').fontSize(12).text('Approval history');
  doc.moveDown(0.3).font('Helvetica').fontSize(9);
  project.statusHistory.forEach((h) => doc.text(`${fmt(h.at)}  ${h.from || 'START'} -> ${h.to}  [${h.byRole || '-'}]`));

  doc.moveDown(2).fontSize(8).fillColor('#666').text('This receipt is system generated. The SHA-256 checksums identify the exact files that were approved.', { align: 'center' });
  doc.end();
}
module.exports = { streamReceipt };
