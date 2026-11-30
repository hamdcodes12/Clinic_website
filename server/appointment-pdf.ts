import PDFDocument from 'pdfkit';
import type { Content } from '../shared/content.js';

type Appointment = {
  reference: string;
  name: string;
  phone: string;
  email: string;
  treatment: string;
  specialist: string;
  date: string;
  time: string;
  status: string;
  slot_id: string | null;
  created_at: string | Date;
};

export function appointmentPdf(appointment: Appointment, content: Content): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: {
        Title: `Appointment ${appointment.reference}`,
        Author: content.clinic.name,
        Subject: 'Clinic appointment record',
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const gray = '#333333';
    const muted = '#777777';
    doc.rect(0, 0, 595.28, 12).fill(gray);
    doc
      .fillColor(gray)
      .font('Helvetica-Bold')
      .fontSize(19)
      .text(content.clinic.name.toUpperCase(), 48, 47);
    doc.fillColor(muted).font('Helvetica').fontSize(9).text('APPOINTMENT RECORD', 48, 76);
    doc.moveTo(48, 105).lineTo(547, 105).strokeColor('#d9d9d9').stroke();

    doc.fillColor(muted).font('Helvetica').fontSize(9).text('BOOKING ID', 48, 126);
    doc.fillColor(gray).font('Helvetica-Bold').fontSize(18).text(appointment.reference, 48, 143);
    doc
      .roundedRect(392, 126, 155, 33, 4)
      .fill(appointment.status === 'confirmed' ? '#e6eee9' : '#eeeeee');
    doc
      .fillColor(gray)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(appointment.status.toUpperCase(), 400, 138, { width: 139, align: 'center' });

    let y = 195;
    const continuation = () => {
      doc.addPage();
      doc.rect(0, 0, 595.28, 12).fill(gray);
      doc
        .fillColor(gray)
        .font('Helvetica-Bold')
        .fontSize(14)
        .text(`${content.clinic.name} · ${appointment.reference}`, 48, 46);
      doc.moveTo(48, 79).lineTo(547, 79).strokeColor('#d9d9d9').stroke();
      y = 105;
    };
    const row = (label: string, value: string) => {
      const display = value || 'Not supplied';
      doc.font('Helvetica-Bold').fontSize(11);
      const height = doc.heightOfString(display, { width: 360 });
      const rowHeight = Math.max(36, height + 14);
      if (y + rowHeight > 710) continuation();
      doc
        .fillColor(muted)
        .font('Helvetica')
        .fontSize(9)
        .text(label.toUpperCase(), 48, y, { width: 130 });
      doc
        .fillColor(gray)
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(display, 185, y - 1, { width: 360 });
      y += rowHeight;
      doc
        .moveTo(48, y - 9)
        .lineTo(547, y - 9)
        .strokeColor('#ededed')
        .stroke();
    };
    const treatment =
      content.treatments.find((item) => item.id === appointment.treatment)?.title ||
      appointment.treatment;
    const specialist =
      content.specialists.find((item) => item.id === appointment.specialist)?.name ||
      'Clinic-guided selection';
    const formattedDate = new Date(`${appointment.date}T12:00:00Z`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    row('Patient', appointment.name);
    row('Phone', `+${appointment.phone.replace(/\D/g, '')}`);
    row('Email', appointment.email);
    row('Treatment', treatment);
    row('Specialist', specialist);
    row('Date', formattedDate);
    row('Time', `${appointment.time} IST`);
    row(
      'Booking type',
      appointment.slot_id ? 'Published appointment time' : 'Preferred time request',
    );

    y += 15;
    doc.font('Helvetica').fontSize(9);
    const addressHeight = doc.heightOfString(content.clinic.address, { width: 465 });
    const boxHeight = Math.max(92, 48 + addressHeight + 20);
    if (y + boxHeight + 100 > 730) continuation();
    doc.roundedRect(48, y, 499, boxHeight, 5).fill('#f2f2f2');
    doc
      .fillColor(gray)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('CLINIC DETAILS', 64, y + 14);
    doc
      .fillColor(gray)
      .font('Helvetica')
      .fontSize(9)
      .text(content.clinic.address, 64, y + 33, { width: 465 })
      .text(`Phone: ${content.clinic.phone}`, 64, y + 38 + addressHeight, { width: 465 });

    const note =
      appointment.status === 'confirmed'
        ? 'Your clinic has confirmed this appointment. Please contact the clinic if you need to make a change.'
        : appointment.status === 'cancelled'
          ? 'This appointment has been cancelled. Contact the clinic to arrange another time.'
          : appointment.status === 'completed'
            ? 'This visit is marked complete in the clinic records.'
            : 'This is a request, not a confirmed appointment. Please wait for the clinic to confirm before visiting.';
    doc
      .fillColor(gray)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(note, 48, y + boxHeight + 23, { width: 499 });
    doc
      .fillColor(muted)
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Generated ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`,
        48,
        748,
      );
    doc.text('Keep this document private. It contains patient contact information.', 48, 763);
    doc.end();
  });
}
