const baseUrl = process.env.SUPABASE_URL;
const apiKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

function configError() {
  if (!baseUrl || !apiKey) throw new Error('Supabase configuration is missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
}

async function request(path, options = {}) {
  configError();
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Supabase request failed:', response.status, detail.slice(0, 500));
    throw new Error('Database request failed. Check Supabase table setup and server environment variables.');
  }
  return response.status === 204 ? null : response.json();
}

function combinedFlat(registration) {
  return [registration.wing, registration.flatNumber].filter(Boolean).join('-');
}

async function createRegistration(registration) {
  const rows = await request('registrations?select=id,child_name,age,wing,flat_number,wing_flat,whatsapp,registered_at', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      child_name: registration.childName,
      age: registration.age,
      wing: registration.wing,
      flat_number: registration.flatNumber,
      wing_flat: combinedFlat(registration),
      whatsapp: registration.whatsapp
    })
  });
  return toClientRecord(rows[0]);
}

async function updateRegistration(id, registration) {
  const rows = await request(`registrations?id=eq.${encodeURIComponent(id)}&select=id,child_name,age,wing,flat_number,wing_flat,whatsapp,registered_at`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      child_name: registration.childName,
      age: registration.age,
      wing: registration.wing,
      flat_number: registration.flatNumber,
      wing_flat: combinedFlat(registration),
      whatsapp: registration.whatsapp
    })
  });
  return rows.length ? toClientRecord(rows[0]) : null;
}

async function getRegistrations() {
  const rows = await request('registrations?select=id,child_name,age,wing,flat_number,wing_flat,whatsapp,registered_at&order=registered_at.desc,id.desc');
  return rows.map(toClientRecord);
}

function toClientRecord(row) {
  const oldFlat = String(row.wing_flat || '');
  const oldSplit = oldFlat.match(/^([^-]+)-(.*)$/);
  return {
    id: row.id,
    childName: row.child_name,
    age: row.age,
    wing: row.wing || oldSplit?.[1] || '',
    flatNumber: row.flat_number || oldSplit?.[2] || '',
    wingFlat: row.wing_flat,
    whatsapp: row.whatsapp,
    registeredAt: row.registered_at
  };
}

module.exports = { createRegistration, updateRegistration, getRegistrations };
