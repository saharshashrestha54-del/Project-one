const { Client } = require('pg');

const client = new Client({
  host: 'localhost', port: 5432,
  user: 'postgres', password: 'postgres',
  database: 'payroll_db',
});

async function run() {
  await client.connect();
  console.log('Connected.\n');

  const tenantRes = await client.query('SELECT id FROM tenants LIMIT 1');
  const empRes    = await client.query('SELECT id FROM employees ORDER BY id LIMIT 2');
  const tenantId  = tenantRes.rows[0].id;
  const empIds    = empRes.rows.map(r => r.id);
  console.log('Tenant:', tenantId, '| Employees:', empIds);

  // Leave type
  const lt = await client.query(
    `INSERT INTO leave_types (tenant_id, name, is_paid, paid_type, allow_encashment)
     VALUES ($1, $2, true, $3, true) RETURNING id`,
    [tenantId, 'Annual Leave', 'FULL']
  );
  const ltId = lt.rows[0].id;
  console.log('Leave type ID:', ltId);

  // Leave settlements for July payroll
  const settlementData = [
    { days: 5, amount: 5000 },
    { days: 3, amount: 3000 },
  ];
  for (let i = 0; i < empIds.length; i++) {
    const { days, amount } = settlementData[i];
    await client.query(
      `INSERT INTO leave_settlements
         (tenant_id, employee_id, leave_type_id, fiscal_year,
          total_allocated, total_used, remaining_balance,
          action, encash_days, carry_forward_days, lapsed_days,
          encash_amount, encash_rate_per_day, status, month)
       VALUES ($1,$2,$3,$4, 15,10,5, $5,$6,0,0, $7,1000,$8,$9)`,
      [tenantId, empIds[i], ltId, '2081',
       'ENCASH', days, amount, 'APPROVED', 'July']
    );
    console.log(`Settlement: emp ${empIds[i]} => ${amount} NPR`);
  }

  // Attendance for July 2026
  let cnt = 0;
  for (const empId of empIds) {
    for (let d = 1; d <= 21; d++) {
      const date   = `2026-07-${String(d).padStart(2, '0')}`;
      const dow    = new Date(date + 'T00:00:00Z').getDay();
      if (dow === 0 || dow === 6) continue; // skip weekends
      await client.query(
        `INSERT INTO attendance (employee_id, date, clock_in, clock_out)
         VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [empId, date, `${date} 09:00:00`, `${date} 17:00:00`]
      );
      cnt++;
    }
  }
  console.log(`Attendance records: ${cnt}`);

  console.log('\n✅ Leave data seeded!');
  console.log('Generate payroll for July 2026 (month=7, year=2026) to test encashment.');
  await client.end();
}

run().catch(e => { console.error('Error:', e.message); process.exit(1); });
