// Una sola sentencia: o se crean ficha y acceso, o no se crea nada.
// El código interno sale del mismo número de la ficha.
export async function createEmployee(sql, { key, name, username = null, hash = null }) {
  await sql`WITH request AS (
      INSERT INTO mb_operation_requests(id) VALUES(${key}) ON CONFLICT DO NOTHING RETURNING id
    ), next AS (
      SELECT nextval(pg_get_serial_sequence('mb_employees','id'))::int AS id FROM request
    ), employee AS (
      INSERT INTO mb_employees(id,code,name)
      SELECT id, 'EMP-' || lpad(id::text, 3, '0'), ${name}::text FROM next RETURNING id
    )
    INSERT INTO mb_users(username,password_hash,role,employee_id)
    SELECT ${username}::text, ${hash}::text, 'employee', id FROM employee WHERE ${username}::text IS NOT NULL`;
}
