const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, overrides = {}) {
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', out)((name) => name in overrides ? overrides[name] : require(name), module, module.exports);
  return module.exports;
}
const schema = load('src/utils/turmasSchema.ts');
const utils = load('src/utils/turmas.ts');
const id = 'f8ff7efe-fa60-48d3-82e0-7f33e083fe3c';

function fixture(allowed = true, dbError = null) {
  const writes = [], refreshes = [];
  const client = { from(table) {
    let operation;
    const chain = {
      insert(data) { operation = { table, type: 'insert', data }; writes.push(operation); return chain; },
      update(data) { operation = { table, type: 'update', data }; writes.push(operation); return chain; },
      delete() { operation = { table, type: 'delete' }; writes.push(operation); return chain; },
      eq(key, value) { if (operation) operation.filter = { key, value }; return chain; },
      select() { return chain; },
      async single() { return { error: dbError, data: table === 'turmas_categoria' && !operation ? { nome: 'Nova categoria' } : { id } }; },
    };
    return chain;
  } };
  const actions = load('src/actions/turmas_data.ts', {
    'next/cache': { revalidatePath: (path) => refreshes.push(path) },
    '@/lib/supabase/server': { createClientServer: async () => client, supabaseAdm: client },
    '@/lib/authGuard': { assertAdmin: async () => allowed ? { ok: true } : { ok: false, details: 'Acesso restrito a administradores.' } },
    '@/utils/turmas': utils,
    '@/utils/turmasSchema': schema,
  });
  return { actions, writes, refreshes };
}

test('all catalogue mutations reject non-admin callers before database writes', async () => {
  const { actions, writes } = fixture(false);
  const results = await Promise.all([
    actions.saveCategoria({ nome: 'Nova', ordem: 0 }),
    actions.saveHorario({ categoria_id: id, nucleo: 'matriz', titulo: 'Seg 9h', ordem: 0 }),
    actions.deleteCategoria(id), actions.deleteHorario(id), actions.listTurmasCatalogo(),
  ]);
  assert.ok(results.every((r) => r.result === 'erro'));
  assert.equal(writes.length, 0);
});

test('invalid inputs and IDs never reach mutation queries', async () => {
  const { actions, writes } = fixture();
  for (const result of [
    await actions.saveCategoria({ nome: '   ', ordem: 0 }),
    await actions.saveCategoria({ nome: 'Nova', ordem: -1 }),
    await actions.saveHorario({ categoria_id: id, nucleo: 'desconhecido', titulo: '9h', ordem: 0 }),
    await actions.deleteHorario('bad-id'),
  ]) assert.equal(result.result, 'erro');
  assert.equal(writes.length, 0);
});

test('editing a schedule preserves its identifier and strips unexpected fields', async () => {
  const { actions, writes, refreshes } = fixture();
  const result = await actions.saveHorario({ categoria_id: id, nucleo: 'minimundo', titulo: '  Seg 10h  ', ordem: 3, valor: 'tampered' }, id);
  assert.equal(result.result, 'sucesso');
  assert.deepEqual(writes[0].data, { categoria_id: id, nucleo: 'minimundo', titulo: 'Seg 10h', ordem: 3 });
  assert.deepEqual(writes[0].filter, { key: 'id', value: id });
  assert.ok(refreshes.includes('/dashboard/plans'));
  assert.ok(refreshes.includes('/dashboard/newsletter'));
});

test('creating a schedule uses a readable, nucleus-specific stable identifier', async () => {
  const { actions, writes } = fixture();
  assert.equal((await actions.saveHorario({ categoria_id: id, nucleo: 'minimundo', titulo: 'Ter 9h', ordem: 1 })).result, 'sucesso');
  assert.equal(writes[0].data.valor, 'MiniMundo Nova categoria Ter 9h');
});

test('database constraints produce actionable category and schedule deletion errors', async () => {
  const category = fixture(true, { code: '23503' });
  assert.match((await category.actions.deleteCategoria(id)).details, /horários vinculados/);
  const schedule = fixture(true, { code: 'P0001' });
  assert.match((await schedule.actions.deleteHorario(id)).details, /planos ou informativos/);
});

test('renamed display labels resolve old values and preserve custom schedules', () => {
  const catalog = utils.groupTurmas([{ id, nome: 'Categoria renomeada', ordem: 0 }], [{ categoria_id: id, nucleo: 'matriz', titulo: 'Novo horário', valor: 'identificador-antigo', ordem: 0 }]);
  assert.equal(utils.turmaDisplayLabel(catalog, 'identificador-antigo'), 'Categoria renomeada Novo horário');
  assert.equal(utils.turmaDisplayLabel(catalog, 'Turma personalizada'), 'Turma personalizada');
});
