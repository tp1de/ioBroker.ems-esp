/* eslint-disable no-empty */

let adapter;

const enums = async function (a, id) {
    adapter = a;
    const name = `ems-esp.${adapter.instance}.${id}`;

    // search for old enum room attributes and delete it
    let res = await adapter.getEnumsAsync('rooms');
    let _result = res['enum.rooms'];
    for (const room in _result) {
        for (const i in _result[room].common.members) {
            if (_result[room].common.members[i] == name && room != adapter.config.room) {
                //adapter.log.info(name+"    "+i+ "   "+ room);
                _result[room].common.members.splice(i, 1);
                await adapter.setForeignObjectAsync(room, _result[room]);
            }
        }
    }

    // search for old enum function attributes and delete it
    res = await adapter.getEnumsAsync('functions');
    _result = res['enum.functions'];
    for (const func in _result) {
        for (const i in _result[func].common.members) {
            if (_result[func].common.members[i] == name && func != adapter.config.function) {
                //adapter.log.info(name+"    "+i+ "   "+ func);
                _result[func].common.members.splice(i, 1);
                await adapter.setForeignObjectAsync(func, _result[func]);
            }
        }
    }

    // add enums room and function attributes
    if (adapter.config.room != '') {
        enum_add(adapter.config.room, name);
    }
    if (adapter.config.function != '') {
        enum_add(adapter.config.function, name);
    }
};

async function enum_add(enumName, id) {
    const enumn = enumName;
    try {
        const obj = await adapter.getForeignObjectAsync(enumn);
        let found = false;
        for (let i = 0; i < obj.common.members.length; i++) {
            if (obj.common.members[i] == id) {
                found = true;
                break;
            }
        }

        if (!found) {
            obj.common.members.push(id);
            await adapter.setForeignObjectAsync(enumn, obj);
        }
    } catch {}
}

const roles = function (a, device, type, uom, writable) {
    adapter = a;
    let role = 'value';
    if (writable == true) {
        role = 'level';
    }
    if (uom == '°C' || uom == 'C') {
        role += '.temperature';
    }

    if (type == 'boolean' && writable == true) {
        role = 'switch.mode';
    }
    if (type == 'boolean' && writable == false) {
        role = 'indicator';
    }
    return role;
};


const clean_duplicate_members = async function (a) {
    adapter = a;
    const badPrefix = `ems-esp.${adapter.instance}.ems-esp.`;
    let removed = 0;

    for (const enumType of ['rooms', 'functions']) {
        let res;
        try {
            res = await adapter.getEnumsAsync(enumType);
        } catch {
            continue;
        }
        const enums = res[`enum.${enumType}`] || {};

        for (const enumName in enums) {
            const obj = enums[enumName];
            if (!obj.common || !Array.isArray(obj.common.members)) {
                continue;
            }
            const before = obj.common.members.length;
            obj.common.members = obj.common.members.filter((m) => !m.startsWith(badPrefix));
            if (obj.common.members.length !== before) {
                removed += before - obj.common.members.length;
                await adapter.setForeignObjectAsync(enumName, obj);
                adapter.log.info(
                    `enum cleanup: removed ${before - obj.common.members.length} invalid member(s) from ${enumName}`,
                );
            }
        }
    }

    if (removed > 0) {
        adapter.log.info(`enum cleanup: ${removed} duplicate-namespace member(s) removed`);
    }
};

module.exports = { enums, roles, clean_duplicate_members };
