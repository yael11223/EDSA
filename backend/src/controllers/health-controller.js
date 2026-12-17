// La salud HTTP no consulta MariaDB: la web sigue disponible sin configurar la BD.
export function health(req, res) {
  res.json({ success: true, message: 'Servidor EDSA Industrial funcionando correctamente' });
}
