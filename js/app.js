/* =====================================================================
   CEM · app.js — punto de entrada. Junta los módulos y arranca la app.
   Cada archivo de js/ declara lo que ofrece (export) y lo que necesita (import).
   ===================================================================== */
import * as m_arranque from './arranque.js';
import * as m_calculo from './calculo.js';
import * as m_red from './red.js';
import * as m_datos from './datos.js';
import * as m_sesion from './sesion.js';
import * as m_marco from './marco.js';
import * as m_hoy from './hoy.js';
import * as m_evaluar from './evaluar.js';
import * as m_pdf from './pdf.js';
import * as m_fichas from './fichas.js';
import * as m_produccion from './produccion.js';
import * as m_config from './config.js';
import * as m_acciones from './acciones.js';
import * as m_cambios from './cambios.js';
import * as m_formularios from './formularios.js';
import * as m_utiles from './utiles.js';
import * as m_escaleta from './escaleta.js';
import * as m_musical from './musical.js';

import * as m_eventos from './eventos.js';
import { RED } from './red.js';
import { toast } from './datos.js';
import { pintaSync } from './marco.js';
import { escuchaSesion, init } from './sesion.js';
import { A } from './acciones.js';
import { C } from './cambios.js';
import { F } from './formularios.js';
import { A_ESC, C_ESC, F_ESC } from './escaleta.js';
import { A_MUS, C_MUS, F_MUS } from './musical.js';
import { A_GUI, C_GUI, F_GUI } from './guion.js';
import * as m_guion from './guion.js';
import { A_DIA, C_DIA, F_DIA } from './diario.js';
import { A_CAN, C_CAN, F_CAN } from './canciones.js';
import * as m_canciones from './canciones.js';
import { A_OBJ, C_OBJ, F_OBJ } from './escenografia.js';
import * as m_escenografia from './escenografia.js';
import { A_NOT, C_NOT } from './notas.js';
import * as m_notas from './notas.js';
import { A_PLAN, C_PLAN } from './planifica.js';
import { C_DUR } from './duraciones.js';
import * as m_planifica from './planifica.js';
import { A_ENS } from './ensayo.js';
import * as m_ensayo from './ensayo.js';
import { A_FUN, C_FUN } from './funcion.js';
import * as m_funcion from './funcion.js';
import { A_EST } from './estadisticas.js';
import { A_REP } from './repertorio.js';
import { A_ROLES, A_EVRES } from './evaluar.js';
import * as m_estadisticas from './estadisticas.js';
import { A_LEC } from './lectura.js';
import * as m_lectura from './lectura.js';
import * as m_diario from './diario.js';
import { A_HJA } from './hojaalumno.js';
import * as m_hojaalumno from './hojaalumno.js';
import { A_REG } from './regiduria.js';
import { A_CLS, C_CLS } from './classroom.js';
import { A_MES, C_MES } from './mes.js';
import * as m_mes from './mes.js';
import * as m_classroom from './classroom.js';
import * as m_regiduria from './regiduria.js';

// La escaleta añade sus propias acciones, cambios y formularios a los generales
Object.assign(A,A_ESC,A_MUS,A_GUI,A_DIA,A_CAN,A_OBJ,A_LEC,A_PLAN,A_ENS,A_FUN,A_EST,A_REP,A_ROLES,A_EVRES,A_NOT,A_HJA,A_REG,A_CLS,A_MES);Object.assign(C,C_DUR,C_ESC,C_MUS,C_GUI,C_DIA,C_CAN,C_OBJ,C_PLAN,C_FUN,C_NOT,C_CLS,C_MES);Object.assign(F,F_ESC,F_MUS,F_GUI,F_DIA,F_CAN,F_OBJ);

const MODULOS=[m_arranque, m_calculo, m_red, m_datos, m_sesion, m_marco, m_hoy, m_evaluar, m_pdf, m_fichas, m_produccion, m_config, m_acciones, m_cambios, m_formularios, m_utiles, m_escaleta, m_musical, m_guion, m_diario, m_canciones, m_escenografia, m_lectura, m_notas, m_planifica, m_ensayo, m_funcion, m_estadisticas, m_eventos, m_hojaalumno, m_regiduria, m_classroom, m_mes];

// Ayuda para revisar y probar desde la consola del navegador: CEM.DB, CEM.view, CEM.render()…
const duenoDe=k=>typeof k==='string'?MODULOS.find(m=>k in m):undefined;
window.CEM=new Proxy({},{
  has:(_,k)=>!!duenoDe(k),
  get:(_,k)=>{const m=duenoDe(k);return m?m[k]:undefined},
  set:(_,k,v)=>{const m=MODULOS.find(m=>('set_'+k) in m);if(!m)return false;m['set_'+k](v);return true},
});

RED.ganchos({ toast, pinta: pintaSync });   // red.js no importa nada: se le pasan estas dos funciones
escuchaSesion();
init();
