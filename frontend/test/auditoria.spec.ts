import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detalleLegible } from '../lib/auditoria.ts';

test('Auditoría: el detalle reemplaza códigos por nombres legibles', () => {
  assert.equal(
    detalleLegible('Rol modificado de [RECEPCIONISTA] a [ADMINISTRADOR] para el usuario Ana.'),
    'Rol modificado de Asesor de servicios a Administrador para el usuario Ana.'
  );
  assert.equal(
    detalleLegible('Estado cambiado a [INACTIVO] para el usuario Ana.'),
    'Estado cambiado a desactivada para el usuario Ana.'
  );
  assert.equal(
    detalleLegible('Cotización N° 9 cambió de BORRADOR a APROBADA.'),
    'Cotización N° 9 cambió de Borrador a Aprobada.'
  );
  // Un código desconocido se deja tal cual
  assert.equal(detalleLegible('Algo [DESCONOCIDO]'), 'Algo [DESCONOCIDO]');
});
