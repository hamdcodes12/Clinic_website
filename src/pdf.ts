export async function appointmentDocument(
  path: string,
  reference: string,
  action: 'view' | 'download' | 'print',
  options: { csrf?: string; idempotencyKey?: string } = {},
) {
  const tab = action === 'view' || action === 'print' ? window.open('', '_blank') : null;
  try {
    const response = await fetch(path, {
      method: options.idempotencyKey ? 'POST' : 'GET',
      credentials: 'same-origin',
      headers: {
        ...(options.idempotencyKey ? { 'Content-Type': 'application/json' } : {}),
        ...(options.csrf ? { 'x-csrf-token': options.csrf } : {}),
      },
      ...(options.idempotencyKey
        ? { body: JSON.stringify({ idempotencyKey: options.idempotencyKey }) }
        : {}),
    });
    if (!response.ok) {
      const details = await response.json().catch(() => ({}));
      throw new Error(details.error || 'Could not open the appointment document.');
    }
    const url = URL.createObjectURL(await response.blob());
    if (action === 'download') {
      const link = document.createElement('a');
      link.href = url;
      link.download = `${reference}.pdf`;
      link.click();
    } else if (tab) {
      tab.location.href = url;
      if (action === 'print') tab.addEventListener('load', () => tab.print(), { once: true });
    } else {
      throw new Error('Allow pop-up windows to view or print the appointment PDF.');
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
