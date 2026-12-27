// Banco de pruebas: ministerio, lengua y fondo cambian en todas las piezas a la vez.
const GOBIERNO={es:'Gobierno de España',ca:'Govern d’Espanya',gl:'Goberno de España',eu:'Espainiako Gobernua'};
const MINISTERIOS={
 hacienda:{es:'Ministerio de Hacienda',ca:'Ministeri d’Hisenda',gl:'Ministerio de Facenda',eu:'Ogasun Ministerioa',aviso:'Guarda el borrador de la renta'},
 interior:{es:'Ministerio del Interior',ca:'Ministeri de l’Interior',gl:'Ministerio do Interior',eu:'Barne Ministerioa',aviso:'Renueva el DNI antes de que caduque'},
 sanidad:{es:'Ministerio de Sanidad',ca:'Ministeri de Sanitat',gl:'Ministerio de Sanidade',eu:'Osasun Ministerioa',aviso:'Vacúnate de la gripe'},
 defensa:{es:'Ministerio de Defensa',ca:'Ministeri de Defensa',gl:'Ministerio de Defensa',eu:'Defentsa Ministerioa',aviso:'Ven a la jornada de puertas abiertas'},
 presidencia:{es:'Ministerio de la Presidencia, Justicia y Relaciones con las Cortes',ca:'Ministeri de la Presidència, Justícia i Relacions amb les Corts',gl:'Ministerio da Presidencia, Xustiza e Relacións coas Cortes',eu:'Presidentetzako, Justiziako eta Gorteekiko Harremanetarako Ministerioa',aviso:'Opina sobre la ley antes de que se apruebe'},
 inclusion:{es:'Ministerio de Inclusión, Seguridad Social y Migraciones',ca:'Ministeri d’Inclusió, Seguretat Social i Migracions',gl:'Ministerio de Inclusión, Seguridade Social e Migracións',eu:'Inklusio, Gizarte Segurantza eta Migrazioetako Ministerioa',aviso:'Mira cuánto has cotizado'}};
const mandos=document.querySelector('.mandos'),banco=document.querySelector('.banco'),estado=document.querySelector('.pruebas [role=status]');
function probar(e) {
 const {ministerio,lengua,fondo}=Object.fromEntries(new FormData(mandos)),m=MINISTERIOS[ministerio];
 for(const n of banco.querySelectorAll('[data-gob]')){n.textContent=GOBIERNO[lengua];n.lang=lengua;}
 for(const n of banco.querySelectorAll('[data-min]')){n.textContent=m[lengua];n.lang=lengua;}
 banco.querySelector('[data-aviso]').textContent=m.aviso;
 banco.dataset.fondo=fondo;banco.toggleAttribute('data-largo',m[lengua].length>34);
 if(e)estado.textContent=`${m[lengua]}, fondo ${fondo}.`;
}
mandos.addEventListener('input',probar);mandos.addEventListener('submit',e=>e.preventDefault());probar();
