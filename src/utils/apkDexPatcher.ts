import crypto from 'crypto';
import zlib from 'zlib';

// Dalvik opcode word lengths and index reference kinds
export type DexRefKind = 'none' | 'string' | 'type' | 'field' | 'method';

export interface DexOpSpec {
  len: number; // in 16-bit code units
  ref: DexRefKind;
  refWordOffset?: number; // word index carrying the ref (default 1)
  jumbo?: boolean; // true for 32-bit string ref (0x1b)
}

function buildOpcodeTable(): DexOpSpec[] {
  const table: DexOpSpec[] = Array.from({ length: 256 }, () => ({ len: 1, ref: 'none' }));

  // 2-word opcodes (non-ref)
  const twoWordPlain = [
    0x02, 0x05, 0x08, 0x13, 0x15, 0x16, 0x19, 0x29,
    0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37,
    0x38, 0x39, 0x3a, 0x3b, 0x3c, 0x3d,
    0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4a, 0x4b, 0x4c, 0x4d, 0x4e, 0x4f, 0x50, 0x51,
  ];
  for (const op of twoWordPlain) table[op] = { len: 2, ref: 'none' };
  for (let op = 0x90; op <= 0xaf; op++) table[op] = { len: 2, ref: 'none' };
  for (let op = 0xd0; op <= 0xe2; op++) table[op] = { len: 2, ref: 'none' };

  // 3-word opcodes (non-ref)
  for (const op of [0x03, 0x06, 0x09, 0x14, 0x17, 0x26, 0x2a, 0x2b, 0x2c]) {
    table[op] = { len: 3, ref: 'none' };
  }

  // 5-word opcodes
  table[0x18] = { len: 5, ref: 'none' };

  // String references
  table[0x1a] = { len: 2, ref: 'string', refWordOffset: 1 };
  table[0x1b] = { len: 3, ref: 'string', refWordOffset: 1, jumbo: true };

  // Type references
  table[0x1c] = { len: 2, ref: 'type', refWordOffset: 1 };
  table[0x1f] = { len: 2, ref: 'type', refWordOffset: 1 };
  table[0x20] = { len: 2, ref: 'type', refWordOffset: 1 };
  table[0x22] = { len: 2, ref: 'type', refWordOffset: 1 };
  table[0x23] = { len: 2, ref: 'type', refWordOffset: 1 };
  table[0x24] = { len: 3, ref: 'type', refWordOffset: 1 };
  table[0x25] = { len: 3, ref: 'type', refWordOffset: 1 };

  // Field references (0x52..0x6d)
  for (let op = 0x52; op <= 0x6d; op++) {
    table[op] = { len: 2, ref: 'field', refWordOffset: 1 };
  }

  // Method references (0x6e..0x72, 0x74..0x78)
  for (const op of [0x6e, 0x6f, 0x70, 0x71, 0x72, 0x74, 0x75, 0x76, 0x77, 0x78]) {
    table[op] = { len: 3, ref: 'method', refWordOffset: 1 };
  }

  return table;
}

export const OPCODE_TABLE = buildOpcodeTable();

export function adler32(buf: Buffer): number {
  let a = 1;
  let b = 0;
  const MOD = 65521;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]) % MOD;
    b = (b + a) % MOD;
  }
  return ((b << 16) | a) >>> 0;
}

function readUleb128(buf: Buffer, pos: number): { value: number; next: number } {
  let result = 0;
  let shift = 0;
  let p = pos;
  while (true) {
    const b = buf[p++];
    result |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7;
  }
  return { value: result >>> 0, next: p };
}

function readSleb128(buf: Buffer, pos: number): { value: number; next: number } {
  let result = 0;
  let shift = 0;
  let p = pos;
  let b = 0;
  while (true) {
    b = buf[p++];
    result |= (b & 0x7f) << shift;
    shift += 7;
    if ((b & 0x80) === 0) break;
  }
  if (shift < 32 && (b & 0x40) !== 0) {
    result |= (~0 << shift);
  }
  return { value: result | 0, next: p };
}

function writeUleb128(value: number): number[] {
  const out: number[] = [];
  let v = value >>> 0;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    out.push(b);
  } while (v !== 0);
  return out;
}

function writeSleb128(value: number): number[] {
  const out: number[] = [];
  let v = value | 0;
  let more = true;
  while (more) {
    let b = v & 0x7f;
    v >>= 7;
    const signBit = (b & 0x40) !== 0;
    if ((v === 0 && !signBit) || (v === -1 && signBit)) {
      more = false;
    } else {
      b |= 0x80;
    }
    out.push(b);
  }
  return out;
}

function encodeMutf8String(str: string): Buffer {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c !== 0 && c <= 0x7f) {
      bytes.push(c);
    } else if (c <= 0x7ff) {
      bytes.push(0xc0 | (0x1f & (c >> 6)));
      bytes.push(0x80 | (0x3f & c));
    } else {
      bytes.push(0xe0 | (0x0f & (c >> 12)));
      bytes.push(0x80 | (0x3f & (c >> 6)));
      bytes.push(0x80 | (0x3f & c));
    }
  }
  bytes.push(0);
  return Buffer.concat([Buffer.from(writeUleb128(str.length)), Buffer.from(bytes)]);
}

function compareDexStrings(a: string, b: string): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const ca = a.charCodeAt(i);
    const cb = b.charCodeAt(i);
    if (ca !== cb) return ca < cb ? -1 : 1;
  }
  return a.length - b.length;
}

export interface ParsedProtoKey {
  ret: string;
  params: string[];
}

export interface ParsedFieldRef {
  cls: string;
  type: string;
  name: string;
}

export interface ParsedMethodRef {
  cls: string;
  name: string;
  ret: string;
  params: string[];
}

export interface ParsedTryItem {
  startAddr: number;
  insnCount: number;
  handler: {
    handlers: { type: string; addr: number }[];
    catchAllAddr: number | null;
  };
}

export interface ParsedCodeItem {
  registersSize: number;
  insSize: number;
  outsSize: number;
  insns: number[];
  tries: ParsedTryItem[];
  // Original refs (already mapped by symbol strings so builder remaps cleanly)
  remapped?: boolean;
}

export interface ParsedEncodedField {
  field: ParsedFieldRef;
  accessFlags: number;
}

export interface ParsedEncodedMethod {
  method: ParsedMethodRef;
  accessFlags: number;
  code: ParsedCodeItem | null;
  annotations?: string[]; // annotation type descriptors (visibility runtime)
}

export interface ParsedClassDef {
  cls: string;
  accessFlags: number;
  superCls: string | null;
  interfaces: string[];
  sourceFile: string | null;
  staticFields: ParsedEncodedField[];
  instanceFields: ParsedEncodedField[];
  directMethods: ParsedEncodedMethod[];
  virtualMethods: ParsedEncodedMethod[];
}

function parseMethodCode(
  dex: Buffer,
  codeOff: number,
  types: string[],
  fields: ParsedFieldRef[],
  methods: ParsedMethodRef[]
): ParsedCodeItem {
  const registersSize = dex.readUInt16LE(codeOff);
  const insSize = dex.readUInt16LE(codeOff + 2);
  const outsSize = dex.readUInt16LE(codeOff + 4);
  const triesSize = dex.readUInt16LE(codeOff + 6);
  const insnsSize = dex.readUInt32LE(codeOff + 12);
  const insns: number[] = [];
  for (let i = 0; i < insnsSize; i++) {
    insns.push(dex.readUInt16LE(codeOff + 16 + i * 2));
  }

  const tries: ParsedTryItem[] = [];
  if (triesSize > 0) {
    let p = codeOff + 16 + insnsSize * 2;
    if (insnsSize % 2 === 1) p += 2;
    const rawTries: { startAddr: number; insnCount: number; handlerOff: number }[] = [];
    for (let i = 0; i < triesSize; i++) {
      rawTries.push({
        startAddr: dex.readUInt32LE(p),
        insnCount: dex.readUInt16LE(p + 4),
        handlerOff: dex.readUInt16LE(p + 6),
      });
      p += 8;
    }
    const listStart = p;
    for (const rt of rawTries) {
      let hp = listStart + rt.handlerOff;
      const sz = readSleb128(dex, hp);
      hp = sz.next;
      const absSize = Math.abs(sz.value);
      const handlers: { type: string; addr: number }[] = [];
      for (let j = 0; j < absSize; j++) {
        const tIdx = readUleb128(dex, hp);
        const addr = readUleb128(dex, tIdx.next);
        hp = addr.next;
        handlers.push({ type: types[tIdx.value], addr: addr.value });
      }
      let catchAllAddr: number | null = null;
      if (sz.value <= 0) {
        const ca = readUleb128(dex, hp);
        catchAllAddr = ca.value;
      }
      tries.push({
        startAddr: rt.startAddr,
        insnCount: rt.insnCount,
        handler: { handlers, catchAllAddr },
      });
    }
  }

  return { registersSize, insSize, outsSize, insns, tries };
}

export function getInsnLength(insns: number[], offset: number): number {
  const unit = insns[offset];
  const op = unit & 0xff;
  if (op === 0x00) {
    const hi = (unit >> 8) & 0xff;
    if (hi === 0x01) {
      const sz = insns[offset + 1];
      return 4 + sz * 2;
    }
    if (hi === 0x02) {
      const sz = insns[offset + 1];
      return 2 + sz * 4;
    }
    if (hi === 0x03) {
      const width = insns[offset + 1];
      const count = insns[offset + 2] | (insns[offset + 3] << 16);
      return 4 + Math.floor((count * width + 1) / 2);
    }
  }
  return OPCODE_TABLE[op].len;
}

export interface DecodedDexSummary {
  fileSize: number;
  headerChecksumValid: boolean;
  headerSha1Valid: boolean;
  strings: string[];
  types: string[];
  fields: ParsedFieldRef[];
  methods: ParsedMethodRef[];
  classes: ParsedClassDef[];
}

export function parseAndVerifyDex(dex: Buffer): DecodedDexSummary {
  if (dex.subarray(0, 8).toString('ascii') !== 'dex\n035\x00') {
    throw new Error('Invalid DEX 035 magic');
  }
  const fileSize = dex.readUInt32LE(32);
  if (fileSize !== dex.length) {
    throw new Error(`DEX file_size mismatch: header=${fileSize} actual=${dex.length}`);
  }
  const expectedChecksum = dex.readUInt32LE(8);
  const actualChecksum = adler32(dex.subarray(12));
  const headerChecksumValid = expectedChecksum === actualChecksum;
  if (!headerChecksumValid) {
    throw new Error(`DEX checksum mismatch: expected=0x${expectedChecksum.toString(16)} actual=0x${actualChecksum.toString(16)}`);
  }
  const expectedSha1 = dex.subarray(12, 32);
  const actualSha1 = crypto.createHash('sha1').update(dex.subarray(32)).digest();
  const headerSha1Valid = expectedSha1.equals(actualSha1);
  if (!headerSha1Valid) {
    throw new Error('DEX SHA-1 signature mismatch');
  }

  const strCnt = dex.readUInt32LE(56);
  const strOff = dex.readUInt32LE(60);
  const strings: string[] = [];
  for (let i = 0; i < strCnt; i++) {
    const o = dex.readUInt32LE(strOff + i * 4);
    const u = readUleb128(dex, o);
    const zeroPos = dex.indexOf(0, u.next);
    const s = dex.subarray(u.next, zeroPos).toString('utf8');
    if (i > 0 && compareDexStrings(strings[i - 1], s) >= 0) {
      throw new Error(`DEX string_ids not sorted at index ${i}: ${strings[i - 1]} >= ${s}`);
    }
    strings.push(s);
  }

  const typeCnt = dex.readUInt32LE(64);
  const typeOff = dex.readUInt32LE(68);
  const types: string[] = [];
  let prevTypeStrIdx = -1;
  for (let i = 0; i < typeCnt; i++) {
    const strIdx = dex.readUInt32LE(typeOff + i * 4);
    if (strIdx <= prevTypeStrIdx) {
      throw new Error(`DEX type_ids not sorted at index ${i}`);
    }
    prevTypeStrIdx = strIdx;
    types.push(strings[strIdx]);
  }

  const protoCnt = dex.readUInt32LE(72);
  const protoOff = dex.readUInt32LE(76);
  const protos: ParsedProtoKey[] = [];
  for (let i = 0; i < protoCnt; i++) {
    const rIdx = dex.readUInt32LE(protoOff + i * 12 + 4);
    const pOff = dex.readUInt32LE(protoOff + i * 12 + 8);
    const params: string[] = [];
    if (pOff !== 0) {
      if (pOff % 4 !== 0) throw new Error(`DEX type_list unaligned at 0x${pOff.toString(16)}`);
      const plen = dex.readUInt32LE(pOff);
      for (let j = 0; j < plen; j++) {
        params.push(types[dex.readUInt16LE(pOff + 4 + j * 2)]);
      }
    }
    protos.push({ ret: types[rIdx], params });
  }

  const fieldCnt = dex.readUInt32LE(80);
  const fieldOff = dex.readUInt32LE(84);
  const fields: ParsedFieldRef[] = [];
  for (let i = 0; i < fieldCnt; i++) {
    const cIdx = dex.readUInt16LE(fieldOff + i * 8);
    const tIdx = dex.readUInt16LE(fieldOff + i * 8 + 2);
    const nIdx = dex.readUInt32LE(fieldOff + i * 8 + 4);
    fields.push({ cls: types[cIdx], type: types[tIdx], name: strings[nIdx] });
  }

  const methCnt = dex.readUInt32LE(88);
  const methOff = dex.readUInt32LE(92);
  const methods: ParsedMethodRef[] = [];
  for (let i = 0; i < methCnt; i++) {
    const cIdx = dex.readUInt16LE(methOff + i * 8);
    const pIdx = dex.readUInt16LE(methOff + i * 8 + 2);
    const nIdx = dex.readUInt32LE(methOff + i * 8 + 4);
    methods.push({
      cls: types[cIdx],
      name: strings[nIdx],
      ret: protos[pIdx].ret,
      params: protos[pIdx].params,
    });
  }

  const clsCnt = dex.readUInt32LE(96);
  const clsOff = dex.readUInt32LE(100);
  const classes: ParsedClassDef[] = [];
  for (let i = 0; i < clsCnt; i++) {
    const base = clsOff + i * 32;
    const cIdx = dex.readUInt32LE(base);
    const acc = dex.readUInt32LE(base + 4);
    const scIdx = dex.readUInt32LE(base + 8);
    const ifOff = dex.readUInt32LE(base + 12);
    const sfIdx = dex.readUInt32LE(base + 16);
    const annOff = dex.readUInt32LE(base + 20);
    const cdOff = dex.readUInt32LE(base + 24);

    const interfaces: string[] = [];
    if (ifOff !== 0) {
      if (ifOff % 4 !== 0) throw new Error(`DEX interfaces type_list unaligned at 0x${ifOff.toString(16)}`);
      const ilen = dex.readUInt32LE(ifOff);
      for (let j = 0; j < ilen; j++) {
        interfaces.push(types[dex.readUInt16LE(ifOff + 4 + j * 2)]);
      }
    }

    const methodAnnMap = new Map<number, string[]>();
    if (annOff !== 0) {
      if (annOff % 4 !== 0) throw new Error(`DEX annotations_directory unaligned at 0x${annOff.toString(16)}`);
      const mAnnCnt = dex.readUInt32LE(annOff + 8);
      for (let j = 0; j < mAnnCnt; j++) {
        const midx = dex.readUInt32LE(annOff + 16 + j * 8);
        const setOff = dex.readUInt32LE(annOff + 16 + j * 8 + 4);
        const setSz = dex.readUInt32LE(setOff);
        const annTypes: string[] = [];
        for (let k = 0; k < setSz; k++) {
          const itemOff = dex.readUInt32LE(setOff + 4 + k * 4);
          const annTypeU = readUleb128(dex, itemOff + 1);
          annTypes.push(types[annTypeU.value]);
        }
        methodAnnMap.set(midx, annTypes);
      }
    }

    const staticFields: ParsedEncodedField[] = [];
    const instanceFields: ParsedEncodedField[] = [];
    const directMethods: ParsedEncodedMethod[] = [];
    const virtualMethods: ParsedEncodedMethod[] = [];

    if (cdOff !== 0) {
      let p = cdOff;
      const sfCnt = readUleb128(dex, p); p = sfCnt.next;
      const ifCnt = readUleb128(dex, p); p = ifCnt.next;
      const dmCnt = readUleb128(dex, p); p = dmCnt.next;
      const vmCnt = readUleb128(dex, p); p = vmCnt.next;

      let curField = 0;
      for (let j = 0; j < sfCnt.value; j++) {
        const diff = readUleb128(dex, p);
        const fAcc = readUleb128(dex, diff.next);
        p = fAcc.next;
        curField += diff.value;
        staticFields.push({ field: fields[curField], accessFlags: fAcc.value });
      }
      curField = 0;
      for (let j = 0; j < ifCnt.value; j++) {
        const diff = readUleb128(dex, p);
        const fAcc = readUleb128(dex, diff.next);
        p = fAcc.next;
        curField += diff.value;
        instanceFields.push({ field: fields[curField], accessFlags: fAcc.value });
      }
      let curMethod = 0;
      for (let j = 0; j < dmCnt.value; j++) {
        const diff = readUleb128(dex, p);
        const mAcc = readUleb128(dex, diff.next);
        const co = readUleb128(dex, mAcc.next);
        p = co.next;
        curMethod += diff.value;
        let code: ParsedCodeItem | null = null;
        if (co.value !== 0) {
          if (co.value % 4 !== 0) throw new Error(`DEX code_item unaligned at 0x${co.value.toString(16)}`);
          code = parseMethodCode(dex, co.value, types, fields, methods);
          verifyCodeItemInstructions(code, `${methods[curMethod].cls}->${methods[curMethod].name}`, strings.length, types.length, fields.length, methods.length);
        }
        directMethods.push({
          method: methods[curMethod],
          accessFlags: mAcc.value,
          code,
          annotations: methodAnnMap.get(curMethod),
        });
      }
      curMethod = 0;
      for (let j = 0; j < vmCnt.value; j++) {
        const diff = readUleb128(dex, p);
        const mAcc = readUleb128(dex, diff.next);
        const co = readUleb128(dex, mAcc.next);
        p = co.next;
        curMethod += diff.value;
        let code: ParsedCodeItem | null = null;
        if (co.value !== 0) {
          if (co.value % 4 !== 0) throw new Error(`DEX code_item unaligned at 0x${co.value.toString(16)}`);
          code = parseMethodCode(dex, co.value, types, fields, methods);
          verifyCodeItemInstructions(code, `${methods[curMethod].cls}->${methods[curMethod].name}`, strings.length, types.length, fields.length, methods.length);
        }
        virtualMethods.push({
          method: methods[curMethod],
          accessFlags: mAcc.value,
          code,
          annotations: methodAnnMap.get(curMethod),
        });
      }
    }

    classes.push({
      cls: types[cIdx],
      accessFlags: acc,
      superCls: scIdx === 0xffffffff ? null : types[scIdx],
      interfaces,
      sourceFile: sfIdx === 0xffffffff ? null : strings[sfIdx],
      staticFields,
      instanceFields,
      directMethods,
      virtualMethods,
    });
  }

  return {
    fileSize,
    headerChecksumValid,
    headerSha1Valid,
    strings,
    types,
    fields,
    methods,
    classes,
  };
}

function verifyCodeItemInstructions(
  code: ParsedCodeItem,
  label: string,
  strCnt: number,
  typeCnt: number,
  fieldCnt: number,
  methCnt: number
) {
  const insnStarts = new Set<number>();
  let pc = 0;
  while (pc < code.insns.length) {
    insnStarts.add(pc);
    const unit = code.insns[pc];
    const op = unit & 0xff;
    const len = getInsnLength(code.insns, pc);
    if (pc + len > code.insns.length) {
      throw new Error(`Instruction overrun in ${label} at pc=${pc} op=0x${op.toString(16)}`);
    }
    const spec = OPCODE_TABLE[op];
    if (spec.ref === 'string') {
      const idx = spec.jumbo
        ? (code.insns[pc + 1] | (code.insns[pc + 2] << 16)) >>> 0
        : code.insns[pc + 1];
      if (idx >= strCnt) throw new Error(`Invalid string@${idx} in ${label}`);
    } else if (spec.ref === 'type') {
      const idx = code.insns[pc + 1];
      if (idx >= typeCnt) throw new Error(`Invalid type@${idx} in ${label}`);
    } else if (spec.ref === 'field') {
      const idx = code.insns[pc + 1];
      if (idx >= fieldCnt) throw new Error(`Invalid field@${idx} in ${label}`);
    } else if (spec.ref === 'method') {
      const idx = code.insns[pc + 1];
      if (idx >= methCnt) throw new Error(`Invalid method@${idx} in ${label}`);
    }
    pc += len;
  }

  // Verify all branch targets and try/catch boundaries land on valid instruction starts
  pc = 0;
  while (pc < code.insns.length) {
    const unit = code.insns[pc];
    const op = unit & 0xff;
    const hi = (unit >> 8) & 0xff;
    if (op === 0x28) {
      const off = (hi << 24) >> 24;
      if (!insnStarts.has(pc + off)) throw new Error(`Bad goto target in ${label} at pc=${pc}`);
    } else if (op === 0x29) {
      const off = (code.insns[pc + 1] << 16) >> 16;
      if (!insnStarts.has(pc + off)) throw new Error(`Bad goto/16 target in ${label} at pc=${pc}`);
    } else if ((op >= 0x32 && op <= 0x3d)) {
      const off = (code.insns[pc + 1] << 16) >> 16;
      if (!insnStarts.has(pc + off)) throw new Error(`Bad branch target in ${label} at pc=${pc}`);
    }
    pc += getInsnLength(code.insns, pc);
  }
  let prevEnd = 0;
  for (const t of code.tries) {
    if (t.insnCount <= 0) {
      throw new Error(`Try insnCount ${t.insnCount} must be > 0 in ${label}`);
    }
    if (t.startAddr < prevEnd) {
      throw new Error(`Overlapping or unsorted try_item [${t.startAddr}..${t.startAddr + t.insnCount}] after prevEnd=${prevEnd} in ${label}`);
    }
    if (!insnStarts.has(t.startAddr)) {
      throw new Error(`Try startAddr ${t.startAddr} not on insn boundary in ${label}`);
    }
    const endAddr = t.startAddr + t.insnCount;
    if (endAddr !== code.insns.length && !insnStarts.has(endAddr)) {
      throw new Error(`Try endAddr ${endAddr} not on insn boundary in ${label}`);
    }
    prevEnd = endAddr;
    for (const h of t.handler.handlers) {
      if (!insnStarts.has(h.addr)) {
        throw new Error(`Catch handler addr ${h.addr} not on insn boundary in ${label}`);
      }
    }
    if (t.handler.catchAllAddr !== null && !insnStarts.has(t.handler.catchAllAddr)) {
      throw new Error(`Catch-all handler addr ${t.handler.catchAllAddr} not on insn boundary in ${label}`);
    }
  }
}

// =============================================================================
// Dalvik Bytecode Symbolic Assembler for Android TV WakeLock & Lifecycle
// =============================================================================
export type Fixup =
  | { type: 'rel16'; pc: number; label: string }
  | { type: 'rel8'; pc: number; label: string }
  | { type: 'string'; wordIdx: number; value: string }
  | { type: 'type'; wordIdx: number; value: string }
  | { type: 'field'; wordIdx: number; value: ParsedFieldRef }
  | { type: 'method'; wordIdx: number; value: ParsedMethodRef };

export class DalvikAsm {
  words: number[] = [];
  labels = new Map<string, number>();
  fixups: Fixup[] = [];
  triesSpec: { start: string; end: string; catchType: string; handler: string }[] = [];

  get pc() {
    return this.words.length;
  }

  label(name: string) {
    this.labels.set(name, this.words.length);
  }

  addTry(start: string, end: string, catchType: string, handler: string) {
    this.triesSpec.push({ start, end, catchType, handler });
  }

  moveWide(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0x04);
  }

  moveObject(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0x07);
  }

  const4(reg: number, val: number) {
    this.words.push(((val & 0xf) << 12) | ((reg & 0xf) << 8) | 0x12);
  }

  const16(reg: number, val: number) {
    this.words.push(((reg & 0xff) << 8) | 0x13, val & 0xffff);
  }

  const32(reg: number, val: number) {
    this.words.push(((reg & 0xff) << 8) | 0x14, val & 0xffff, (val >>> 16) & 0xffff);
  }

  constWide16(reg: number, val: number) {
    this.words.push(((reg & 0xff) << 8) | 0x16, val & 0xffff);
  }

  constWide32(reg: number, val: number) {
    this.words.push(((reg & 0xff) << 8) | 0x17, val & 0xffff, (val >>> 16) & 0xffff);
  }

  constHigh16(reg: number, val32: number) {
    this.words.push(((reg & 0xff) << 8) | 0x15, (val32 >>> 16) & 0xffff);
  }

  constString(reg: number, str: string) {
    const idx = this.words.length + 1;
    this.words.push(((reg & 0xff) << 8) | 0x1a, 0);
    this.fixups.push({ type: 'string', wordIdx: idx, value: str });
  }

  constClass(reg: number, typeDesc: string) {
    const idx = this.words.length + 1;
    this.words.push(((reg & 0xff) << 8) | 0x1c, 0);
    this.fixups.push({ type: 'type', wordIdx: idx, value: typeDesc });
  }

  newInstance(reg: number, typeDesc: string) {
    const idx = this.words.length + 1;
    this.words.push(((reg & 0xff) << 8) | 0x22, 0);
    this.fixups.push({ type: 'type', wordIdx: idx, value: typeDesc });
  }

  newArray(dst: number, sizeReg: number, typeDesc: string) {
    const idx = this.words.length + 1;
    this.words.push(((sizeReg & 0xf) << 12) | ((dst & 0xf) << 8) | 0x23, 0);
    this.fixups.push({ type: 'type', wordIdx: idx, value: typeDesc });
  }

  arrayLength(dst: number, arr: number) {
    this.words.push(((arr & 0xf) << 12) | ((dst & 0xf) << 8) | 0x21);
  }

  agetObject(dst: number, arr: number, idxReg: number) {
    this.words.push(((dst & 0xff) << 8) | 0x46, ((idxReg & 0xff) << 8) | (arr & 0xff));
  }

  aputWide(src: number, arr: number, idxReg: number) {
    this.words.push(((src & 0xff) << 8) | 0x4c, ((idxReg & 0xff) << 8) | (arr & 0xff));
  }

  aputObject(src: number, arr: number, idxReg: number) {
    this.words.push(((src & 0xff) << 8) | 0x4d, ((idxReg & 0xff) << 8) | (arr & 0xff));
  }

  instanceOf(dst: number, obj: number, typeDesc: string) {
    const idx = this.words.length + 1;
    this.words.push(((obj & 0xf) << 12) | ((dst & 0xf) << 8) | 0x20, 0);
    this.fixups.push({ type: 'type', wordIdx: idx, value: typeDesc });
  }

  checkCast(reg: number, typeDesc: string) {
    const idx = this.words.length + 1;
    this.words.push(((reg & 0xff) << 8) | 0x1f, 0);
    this.fixups.push({ type: 'type', wordIdx: idx, value: typeDesc });
  }

  igetObject(dst: number, obj: number, field: ParsedFieldRef) {
    const idx = this.words.length + 1;
    this.words.push(((obj & 0xf) << 12) | ((dst & 0xf) << 8) | 0x54, 0);
    this.fixups.push({ type: 'field', wordIdx: idx, value: field });
  }

  iputObject(src: number, obj: number, field: ParsedFieldRef) {
    const idx = this.words.length + 1;
    this.words.push(((obj & 0xf) << 12) | ((src & 0xf) << 8) | 0x5b, 0);
    this.fixups.push({ type: 'field', wordIdx: idx, value: field });
  }

  sgetInt(dst: number, field: ParsedFieldRef) {
    const idx = this.words.length + 1;
    this.words.push(((dst & 0xff) << 8) | 0x60, 0);
    this.fixups.push({ type: 'field', wordIdx: idx, value: field });
  }

  sgetObject(dst: number, field: ParsedFieldRef) {
    const idx = this.words.length + 1;
    this.words.push(((dst & 0xff) << 8) | 0x62, 0);
    this.fixups.push({ type: 'field', wordIdx: idx, value: field });
  }

  private invoke(opcode: number, regs: number[], method: ParsedMethodRef) {
    const cnt = regs.length;
    const g = cnt === 5 ? regs[4] & 0xf : 0;
    const r0 = regs[0] ?? 0;
    const r1 = regs[1] ?? 0;
    const r2 = regs[2] ?? 0;
    const r3 = regs[3] ?? 0;
    const argWord = ((r3 & 0xf) << 12) | ((r2 & 0xf) << 8) | ((r1 & 0xf) << 4) | (r0 & 0xf);
    const idx = this.words.length + 1;
    this.words.push(((cnt & 0xf) << 12) | ((g & 0xf) << 8) | opcode, 0, argWord);
    this.fixups.push({ type: 'method', wordIdx: idx, value: method });
  }

  invokeVirtual(regs: number[], method: ParsedMethodRef) {
    this.invoke(0x6e, regs, method);
  }
  invokeSuper(regs: number[], method: ParsedMethodRef) {
    this.invoke(0x6f, regs, method);
  }
  invokeDirect(regs: number[], method: ParsedMethodRef) {
    this.invoke(0x70, regs, method);
  }
  invokeStatic(regs: number[], method: ParsedMethodRef) {
    this.invoke(0x71, regs, method);
  }
  invokeInterface(regs: number[], method: ParsedMethodRef) {
    this.invoke(0x72, regs, method);
  }

  moveResult(reg: number) {
    this.words.push(((reg & 0xff) << 8) | 0x0a);
  }
  moveResultWide(reg: number) {
    this.words.push(((reg & 0xff) << 8) | 0x0b);
  }
  moveResultObject(reg: number) {
    this.words.push(((reg & 0xff) << 8) | 0x0c);
  }
  moveException(reg: number) {
    this.words.push(((reg & 0xff) << 8) | 0x0d);
  }

  cmpLong(dst: number, a: number, b: number) {
    this.words.push(((dst & 0xff) << 8) | 0x31, ((b & 0xff) << 8) | (a & 0xff));
  }
  intToLong(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0x81);
  }
  longToInt(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0x84);
  }
  addInt(dst: number, a: number, b: number) {
    this.words.push(((dst & 0xff) << 8) | 0x90, ((b & 0xff) << 8) | (a & 0xff));
  }
  addLong(dst: number, a: number, b: number) {
    this.words.push(((dst & 0xff) << 8) | 0x9b, ((b & 0xff) << 8) | (a & 0xff));
  }
  mulLong(dst: number, a: number, b: number) {
    this.words.push(((dst & 0xff) << 8) | 0x9d, ((b & 0xff) << 8) | (a & 0xff));
  }
  divLong(dst: number, a: number, b: number) {
    this.words.push(((dst & 0xff) << 8) | 0x9e, ((b & 0xff) << 8) | (a & 0xff));
  }
  remLong(dst: number, a: number, b: number) {
    this.words.push(((dst & 0xff) << 8) | 0x9f, ((b & 0xff) << 8) | (a & 0xff));
  }
  addLong2Addr(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0xbb);
  }
  divLong2Addr(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0xbe);
  }
  remLong2Addr(dst: number, src: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0xbf);
  }
  remIntLit16(dst: number, src: number, lit16: number) {
    this.words.push(((src & 0xf) << 12) | ((dst & 0xf) << 8) | 0xd4, lit16 & 0xffff);
  }
  addIntLit8(dst: number, src: number, lit8: number) {
    this.words.push(((dst & 0xff) << 8) | 0xd8, ((lit8 & 0xff) << 8) | (src & 0xff));
  }

  ifEq(a: number, b: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((b & 0xf) << 12) | ((a & 0xf) << 8) | 0x32, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifNe(a: number, b: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((b & 0xf) << 12) | ((a & 0xf) << 8) | 0x33, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifLt(a: number, b: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((b & 0xf) << 12) | ((a & 0xf) << 8) | 0x34, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifGe(a: number, b: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((b & 0xf) << 12) | ((a & 0xf) << 8) | 0x35, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifGt(a: number, b: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((b & 0xf) << 12) | ((a & 0xf) << 8) | 0x36, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifLe(a: number, b: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((b & 0xf) << 12) | ((a & 0xf) << 8) | 0x37, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifEqz(reg: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((reg & 0xff) << 8) | 0x38, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifNez(reg: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((reg & 0xff) << 8) | 0x39, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifLtz(reg: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((reg & 0xff) << 8) | 0x3a, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifGez(reg: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((reg & 0xff) << 8) | 0x3b, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifGtz(reg: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((reg & 0xff) << 8) | 0x3c, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  ifLez(reg: number, targetLabel: string) {
    const pc = this.words.length;
    this.words.push(((reg & 0xff) << 8) | 0x3d, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }
  goto8(targetLabel: string) {
    const pc = this.words.length;
    this.words.push(0x28);
    this.fixups.push({ type: 'rel8', pc, label: targetLabel });
  }
  goto16(targetLabel: string) {
    const pc = this.words.length;
    this.words.push(0x0029, 0);
    this.fixups.push({ type: 'rel16', pc, label: targetLabel });
  }

  returnVoid() {
    this.words.push(0x0e);
  }
  returnVal(reg: number) {
    this.words.push(((reg & 0xff) << 8) | 0x0f);
  }
  returnObject(reg: number) {
    this.words.push(((reg & 0xff) << 8) | 0x11);
  }

  build(registersSize: number, insSize: number, outsSize: number): {
    code: ParsedCodeItem;
    extraRefs: Fixup[];
  } {
    const words = [...this.words];
    const extraRefs: Fixup[] = [];
    for (const fx of this.fixups) {
      if (fx.type === 'rel16') {
        const target = this.labels.get(fx.label);
        if (target === undefined) throw new Error(`Missing label ${fx.label}`);
        words[fx.pc + 1] = (target - fx.pc) & 0xffff;
      } else if (fx.type === 'rel8') {
        const target = this.labels.get(fx.label);
        if (target === undefined) throw new Error(`Missing label ${fx.label}`);
        const rel = target - fx.pc;
        if (rel < -128 || rel > 127) throw new Error(`goto8 out of range: ${rel}`);
        words[fx.pc] = ((rel & 0xff) << 8) | 0x28;
      } else {
        extraRefs.push(fx);
      }
    }

    const tries: ParsedTryItem[] = this.triesSpec.map((t) => {
      const s = this.labels.get(t.start);
      const e = this.labels.get(t.end);
      const h = this.labels.get(t.handler);
      if (s === undefined || e === undefined || h === undefined) {
        throw new Error(`Invalid try labels: ${t.start}..${t.end} -> ${t.handler}`);
      }
      return {
        startAddr: s,
        insnCount: e - s,
        handler: {
          handlers: [{ type: t.catchType, addr: h }],
          catchAllAddr: null,
        },
      };
    });

    return {
      code: {
        registersSize,
        insSize,
        outsSize,
        insns: words,
        tries,
        remapped: true,
      },
      extraRefs,
    };
  }
}

// =============================================================================
// DEX 035 Builder & Structural TV WakeLock Upgrader
// =============================================================================
const F_MA_WEBVIEW: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/webkit/WebView;',
  name: 'webView',
};
export const F_MA_FILE_UPLOAD_CALLBACK: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/webkit/ValueCallback;',
  name: 'fileUploadCallback',
};
export const F_FCC_THIS0: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
  type: 'Lcom/masjid/tv/MainActivity;',
  name: 'this$0',
};
export const M_MA_ATTACH_FILE_CHOOSER: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  name: 'attachFileChooserClient',
  ret: 'V',
  params: [],
};
const F_MA_WAKELOCK: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/os/PowerManager$WakeLock;',
  name: 'wakeLock',
};
const F_MA_PULSE_WAKELOCK: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/os/PowerManager$WakeLock;',
  name: 'pulseWakeLock',
};
const F_MA_CPU_WAKELOCK: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/os/PowerManager$WakeLock;',
  name: 'cpuWakeLock',
};
const F_MA_HANDLER: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/os/Handler;',
  name: 'keepAwakeHandler',
};
const F_MA_MEDIA_SESSION: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  type: 'Landroid/media/session/MediaSession;',
  name: 'mediaSession',
};
const F_MA1_THIS0: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity$1;',
  type: 'Lcom/masjid/tv/MainActivity;',
  name: 'this$0',
};
const F_BRIDGE_THIS0: ParsedFieldRef = {
  cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
  type: 'Lcom/masjid/tv/MainActivity;',
  name: 'this$0',
};

const M_MA_ENSURE_AWAKE: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  name: 'ensureKeepScreenAwake',
  ret: 'V',
  params: [],
};
const M_MA_RELEASE_WL: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  name: 'releaseWakeLock',
  ret: 'V',
  params: [],
};
const M_MA_HIDE_UI: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  name: 'hideSystemUI',
  ret: 'V',
  params: [],
};
const M_MA_RUN: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  name: 'run',
  ret: 'V',
  params: [],
};
const M_MA_RECOVER_RENDERER: ParsedMethodRef = {
  cls: 'Lcom/masjid/tv/MainActivity;',
  name: 'recoverRenderProcess',
  ret: 'V',
  params: ['Landroid/webkit/WebView;'],
};

function buildEnsureKeepScreenAwake(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=6 (locals v0..v4; this=v5), ins=1, outs=5
  // 1. Enforce Window flags (0x01680480), DecorView.setKeepScreenOn(true), WebView.setKeepScreenOn(true), onResume() & resumeTimers()
  a.label('tryWinStart');
  a.invokeVirtual([5], { cls: 'Landroid/app/Activity;', name: 'getWindow', ret: 'Landroid/view/Window;', params: [] });
  a.moveResultObject(0);
  a.ifEqz(0, 'skipWinFlags');
  // 0x01680480 = HARDWARE_ACCELERATED | DISMISS_KEYGUARD | TURN_SCREEN_ON | SHOW_WHEN_LOCKED | FULLSCREEN | KEEP_SCREEN_ON
  a.const32(1, 0x01680480);
  a.invokeVirtual([0, 1], { cls: 'Landroid/view/Window;', name: 'addFlags', ret: 'V', params: ['I'] });
  a.invokeVirtual([0], { cls: 'Landroid/view/Window;', name: 'getDecorView', ret: 'Landroid/view/View;', params: [] });
  a.moveResultObject(0);
  a.ifEqz(0, 'skipWinFlags');
  a.const4(1, 1);
  a.invokeVirtual([0, 1], { cls: 'Landroid/view/View;', name: 'setKeepScreenOn', ret: 'V', params: ['Z'] });
  a.label('skipWinFlags');
  a.igetObject(0, 5, F_MA_WEBVIEW);
  a.ifEqz(0, 'tryWinEnd');
  a.const4(1, 1);
  a.invokeVirtual([0, 1], { cls: 'Landroid/view/View;', name: 'setKeepScreenOn', ret: 'V', params: ['Z'] });
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'onResume', ret: 'V', params: [] });
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'resumeTimers', ret: 'V', params: [] });
  a.label('tryWinEnd');
  a.goto8('tryApi27Start');
  a.label('catchWin');
  a.moveException(0);
  a.addTry('tryWinStart', 'tryWinEnd', 'Ljava/lang/Throwable;', 'catchWin');

  // 2. Android 8.1+ (API 27+) native Activity keep-screen-on & unlock flags (safe try/catch for API 21-26)
  a.label('tryApi27Start');
  a.const4(1, 1);
  a.invokeVirtual([5, 1], { cls: 'Landroid/app/Activity;', name: 'setShowWhenLocked', ret: 'V', params: ['Z'] });
  a.invokeVirtual([5, 1], { cls: 'Landroid/app/Activity;', name: 'setTurnScreenOn', ret: 'V', params: ['Z'] });
  a.label('tryApi27End');
  a.goto8('tryWakeStart');
  a.label('catchApi27');
  a.moveException(0);
  a.addTry('tryApi27Start', 'tryApi27End', 'Ljava/lang/Throwable;', 'catchApi27');

  // 3. Permanent FULL_WAKE_LOCK | ACQUIRE_CAUSES_WAKEUP | ON_AFTER_RELEASE (0x3000001a)
  a.label('tryWakeStart');
  a.igetObject(0, 5, F_MA_WAKELOCK);
  a.ifNez(0, 'checkHeld');
  a.constString(1, 'power');
  a.invokeVirtual([5, 1], { cls: 'Landroid/app/Activity;', name: 'getSystemService', ret: 'Ljava/lang/Object;', params: ['Ljava/lang/String;'] });
  a.moveResultObject(0);
  a.instanceOf(1, 0, 'Landroid/os/PowerManager;');
  a.ifEqz(1, 'checkHeld');
  a.checkCast(0, 'Landroid/os/PowerManager;');
  // 0x3000001a = FULL_WAKE_LOCK (0x1a) | ACQUIRE_CAUSES_WAKEUP (0x10000000) | ON_AFTER_RELEASE (0x20000000)
  a.const32(1, 0x3000001a);
  a.constString(2, 'MasjidTV:KeepAwake');
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/os/PowerManager;',
    name: 'newWakeLock',
    ret: 'Landroid/os/PowerManager$WakeLock;',
    params: ['I', 'Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.const4(1, 0);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'setReferenceCounted',
    ret: 'V',
    params: ['Z'],
  });
  a.iputObject(0, 5, F_MA_WAKELOCK);

  a.label('checkHeld');
  a.igetObject(0, 5, F_MA_WAKELOCK);
  a.ifEqz(0, 'tryWakeEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'isHeld', ret: 'Z', params: [] });
  a.moveResult(1);
  a.ifNez(1, 'tryWakeEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'acquire', ret: 'V', params: [] });
  a.label('tryWakeEnd');
  a.goto8('tryPulseStart');
  a.label('catchWake');
  a.moveException(0);
  a.addTry('tryWakeStart', 'tryWakeEnd', 'Ljava/lang/Throwable;', 'catchWake');

  // 4. Periodic ON_AFTER_RELEASE User-Activity Pulse (MasjidTV:UserActivityPulse):
  // Reuses a single cached pulseWakeLock field (NEVER allocates a new WakeLock/Binder token per tick,
  // eliminating BinderProxy.finalize() TimeoutException crashes during 24/7 operation).
  a.label('tryPulseStart');
  a.igetObject(0, 5, F_MA_PULSE_WAKELOCK);
  a.ifNez(0, 'doPulse');
  a.constString(1, 'power');
  a.invokeVirtual([5, 1], { cls: 'Landroid/app/Activity;', name: 'getSystemService', ret: 'Ljava/lang/Object;', params: ['Ljava/lang/String;'] });
  a.moveResultObject(0);
  a.instanceOf(1, 0, 'Landroid/os/PowerManager;');
  a.ifEqz(1, 'doPulse');
  a.checkCast(0, 'Landroid/os/PowerManager;');
  a.const32(1, 0x3000001a);
  a.constString(2, 'MasjidTV:UserActivityPulse');
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/os/PowerManager;',
    name: 'newWakeLock',
    ret: 'Landroid/os/PowerManager$WakeLock;',
    params: ['I', 'Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.ifEqz(0, 'doPulse');
  a.const4(1, 0);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'setReferenceCounted',
    ret: 'V',
    params: ['Z'],
  });
  a.iputObject(0, 5, F_MA_PULSE_WAKELOCK);

  a.label('doPulse');
  a.igetObject(0, 5, F_MA_PULSE_WAKELOCK);
  a.ifEqz(0, 'tryPulseEnd');
  a.constWide32(1, 1000);
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'acquire',
    ret: 'V',
    params: ['J'],
  });
  a.invokeVirtual([0], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'release',
    ret: 'V',
    params: [],
  });
  a.label('tryPulseEnd');
  a.goto8('tryCpuStart');
  a.label('catchPulse');
  a.moveException(0);
  a.addTry('tryPulseStart', 'tryPulseEnd', 'Ljava/lang/Throwable;', 'catchPulse');

  // 5. CPU PARTIAL_WAKE_LOCK (0x00000001) so Android Doze / OEM standby never suspends WebView or timers
  a.label('tryCpuStart');
  a.igetObject(0, 5, F_MA_CPU_WAKELOCK);
  a.ifNez(0, 'checkCpuHeld');
  a.constString(1, 'power');
  a.invokeVirtual([5, 1], { cls: 'Landroid/app/Activity;', name: 'getSystemService', ret: 'Ljava/lang/Object;', params: ['Ljava/lang/String;'] });
  a.moveResultObject(0);
  a.instanceOf(1, 0, 'Landroid/os/PowerManager;');
  a.ifEqz(1, 'checkCpuHeld');
  a.checkCast(0, 'Landroid/os/PowerManager;');
  a.const4(1, 1); // PARTIAL_WAKE_LOCK = 0x00000001
  a.constString(2, 'MasjidTV:CpuAwake');
  a.invokeVirtual([0, 1, 2], {
    cls: 'Landroid/os/PowerManager;',
    name: 'newWakeLock',
    ret: 'Landroid/os/PowerManager$WakeLock;',
    params: ['I', 'Ljava/lang/String;'],
  });
  a.moveResultObject(0);
  a.const4(1, 0);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/os/PowerManager$WakeLock;',
    name: 'setReferenceCounted',
    ret: 'V',
    params: ['Z'],
  });
  a.iputObject(0, 5, F_MA_CPU_WAKELOCK);

  a.label('checkCpuHeld');
  a.igetObject(0, 5, F_MA_CPU_WAKELOCK);
  a.ifEqz(0, 'tryCpuEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'isHeld', ret: 'Z', params: [] });
  a.moveResult(1);
  a.ifNez(1, 'tryCpuEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'acquire', ret: 'V', params: [] });
  a.label('tryCpuEnd');
  a.goto8('tryMediaStart');
  a.label('catchCpu');
  a.moveException(0);
  a.addTry('tryCpuStart', 'tryCpuEnd', 'Ljava/lang/Throwable;', 'catchCpu');

  // 6. Active native Android MediaSession in PlaybackState.STATE_PLAYING (API 21+):
  // Google TV Ambient Mode, DreamManagerService, and OEM Energy Saver daemons check
  // MediaSessionManager.getActiveSessions() for an active STATE_PLAYING session (same mechanism
  // used by YouTube/Netflix) and suppress screensaver / auto-standby while position advances.
  a.label('tryMediaStart');
  a.igetObject(0, 5, F_MA_MEDIA_SESSION);
  a.ifNez(0, 'updateMediaState');
  a.newInstance(0, 'Landroid/media/session/MediaSession;');
  a.constString(1, 'MasjidTVDisplay');
  a.invokeDirect([0, 5, 1], {
    cls: 'Landroid/media/session/MediaSession;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/String;'],
  });
  a.const4(1, 3); // FLAG_HANDLES_MEDIA_BUTTONS (1) | FLAG_HANDLES_TRANSPORT_CONTROLS (2)
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/media/session/MediaSession;',
    name: 'setFlags',
    ret: 'V',
    params: ['I'],
  });
  a.iputObject(0, 5, F_MA_MEDIA_SESSION);

  a.label('updateMediaState');
  a.igetObject(0, 5, F_MA_MEDIA_SESSION);
  a.ifEqz(0, 'tryMediaEnd');
  a.newInstance(0, 'Landroid/media/session/PlaybackState$Builder;');
  a.invokeDirect([0], {
    cls: 'Landroid/media/session/PlaybackState$Builder;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.const4(1, 3); // PlaybackState.STATE_PLAYING = 3
  a.invokeStatic([], {
    cls: 'Landroid/os/SystemClock;',
    name: 'elapsedRealtime',
    ret: 'J',
    params: [],
  });
  a.moveResultWide(2); // v2,v3 = elapsedRealtime()
  a.constHigh16(4, 0x3f800000); // 1.0f playback speed
  a.invokeVirtual([0, 1, 2, 3, 4], {
    cls: 'Landroid/media/session/PlaybackState$Builder;',
    name: 'setState',
    ret: 'Landroid/media/session/PlaybackState$Builder;',
    params: ['I', 'J', 'F'],
  });
  a.moveResultObject(0);
  a.invokeVirtual([0], {
    cls: 'Landroid/media/session/PlaybackState$Builder;',
    name: 'build',
    ret: 'Landroid/media/session/PlaybackState;',
    params: [],
  });
  a.moveResultObject(1);
  a.igetObject(0, 5, F_MA_MEDIA_SESSION);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/media/session/MediaSession;',
    name: 'setPlaybackState',
    ret: 'V',
    params: ['Landroid/media/session/PlaybackState;'],
  });
  a.const4(1, 1);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/media/session/MediaSession;',
    name: 'setActive',
    ret: 'V',
    params: ['Z'],
  });
  a.label('tryMediaEnd');
  a.goto8('done');
  a.label('catchMedia');
  a.moveException(0);
  a.addTry('tryMediaStart', 'tryMediaEnd', 'Ljava/lang/Throwable;', 'catchMedia');

  a.label('done');
  a.returnVoid();

  return a.build(6, 1, 5);
}

function buildReleaseWakeLock(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=3 (locals v0,v1; this=v2), ins=1, outs=2
  a.label('tryScrStart');
  a.igetObject(0, 2, F_MA_WAKELOCK);
  a.ifEqz(0, 'tryScrEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'isHeld', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'tryScrEnd');
  a.igetObject(0, 2, F_MA_WAKELOCK);
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'release', ret: 'V', params: [] });
  a.label('tryScrEnd');
  a.goto8('tryPulseRelStart');
  a.label('catchScr');
  a.moveException(0);
  a.addTry('tryScrStart', 'tryScrEnd', 'Ljava/lang/Throwable;', 'catchScr');

  a.label('tryPulseRelStart');
  a.igetObject(0, 2, F_MA_PULSE_WAKELOCK);
  a.ifEqz(0, 'tryPulseRelEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'isHeld', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'tryPulseRelEnd');
  a.igetObject(0, 2, F_MA_PULSE_WAKELOCK);
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'release', ret: 'V', params: [] });
  a.label('tryPulseRelEnd');
  a.goto8('tryCpuStart');
  a.label('catchPulseRel');
  a.moveException(0);
  a.addTry('tryPulseRelStart', 'tryPulseRelEnd', 'Ljava/lang/Throwable;', 'catchPulseRel');

  a.label('tryCpuStart');
  a.igetObject(0, 2, F_MA_CPU_WAKELOCK);
  a.ifEqz(0, 'tryCpuEnd');
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'isHeld', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'tryCpuEnd');
  a.igetObject(0, 2, F_MA_CPU_WAKELOCK);
  a.invokeVirtual([0], { cls: 'Landroid/os/PowerManager$WakeLock;', name: 'release', ret: 'V', params: [] });
  a.label('tryCpuEnd');
  a.goto8('tryHdlStart');
  a.label('catchCpu');
  a.moveException(0);
  a.addTry('tryCpuStart', 'tryCpuEnd', 'Ljava/lang/Throwable;', 'catchCpu');

  a.label('tryHdlStart');
  a.igetObject(0, 2, F_MA_HANDLER);
  a.ifEqz(0, 'tryHdlEnd');
  a.invokeVirtual([0, 2], { cls: 'Landroid/os/Handler;', name: 'removeCallbacks', ret: 'V', params: ['Ljava/lang/Runnable;'] });
  a.label('tryHdlEnd');
  a.goto8('tryMediaStart');
  a.label('catchHdl');
  a.moveException(0);
  a.addTry('tryHdlStart', 'tryHdlEnd', 'Ljava/lang/Throwable;', 'catchHdl');

  a.label('tryMediaStart');
  a.igetObject(0, 2, F_MA_MEDIA_SESSION);
  a.ifEqz(0, 'tryMediaEnd');
  a.const4(1, 0);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/media/session/MediaSession;',
    name: 'setActive',
    ret: 'V',
    params: ['Z'],
  });
  a.invokeVirtual([0], {
    cls: 'Landroid/media/session/MediaSession;',
    name: 'release',
    ret: 'V',
    params: [],
  });
  a.const4(0, 0);
  a.iputObject(0, 2, F_MA_MEDIA_SESSION);
  a.label('tryMediaEnd');
  a.goto8('done');
  a.label('catchMedia');
  a.moveException(0);
  a.addTry('tryMediaStart', 'tryMediaEnd', 'Ljava/lang/Throwable;', 'catchMedia');

  a.label('done');
  a.returnVoid();
  return a.build(3, 1, 2);
}

function buildHideSystemUI(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=3 (locals v0,v1; this=v2), ins=1, outs=2
  a.label('tryStart');
  a.invokeVirtual([2], { cls: 'Landroid/app/Activity;', name: 'getWindow', ret: 'Landroid/view/Window;', params: [] });
  a.moveResultObject(0);
  a.ifEqz(0, 'tryEnd');
  a.invokeVirtual([0], { cls: 'Landroid/view/Window;', name: 'getDecorView', ret: 'Landroid/view/View;', params: [] });
  a.moveResultObject(0);
  a.ifEqz(0, 'tryEnd');
  // IMMERSIVE_STICKY | HIDE_NAVIGATION | FULLSCREEN | LAYOUT_STABLE | LAYOUT_HIDE_NAVIGATION | LAYOUT_FULLSCREEN = 0x1706
  a.const16(1, 0x1706);
  a.invokeVirtual([0, 1], { cls: 'Landroid/view/View;', name: 'setSystemUiVisibility', ret: 'V', params: ['I'] });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.returnVoid();
  return a.build(3, 1, 2);
}

function buildLifecycleForward(superName: 'onStart' | 'onPause' | 'onDestroy' | 'onUserInteraction', mode: 'acquire' | 'keep' | 'release'): {
  code: ParsedCodeItem;
  extraRefs: Fixup[];
} {
  const a = new DalvikAsm();
  if (mode === 'acquire') {
    a.invokeSuper([0], { cls: 'Landroid/app/Activity;', name: superName, ret: 'V', params: [] });
    a.invokeVirtual([0], M_MA_RUN);
  } else if (mode === 'keep') {
    a.invokeSuper([0], { cls: 'Landroid/app/Activity;', name: superName, ret: 'V', params: [] });
    a.invokeDirect([0], M_MA_ENSURE_AWAKE);
  } else {
    a.invokeDirect([0], M_MA_RELEASE_WL);
    a.invokeSuper([0], { cls: 'Landroid/app/Activity;', name: superName, ret: 'V', params: [] });
  }
  a.returnVoid();
  return a.build(1, 1, 1);
}

function buildOnStop(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (local v0, this=v1), ins=1, outs=1
  // If the Activity is genuinely finishing (isFinishing() == true), release WakeLocks & MediaSession cleanly;
  // otherwise (Android TV attempting to start Daydream/Ambient Mode or dim display), re-arm run()
  // (which immediately runs ensureKeepScreenAwake(), pulses ON_AFTER_RELEASE user activity, and keeps the 10s loop alive).
  a.invokeSuper([1], { cls: 'Landroid/app/Activity;', name: 'onStop', ret: 'V', params: [] });
  a.invokeVirtual([1], { cls: 'Landroid/app/Activity;', name: 'isFinishing', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'notFinishing');
  a.invokeDirect([1], M_MA_RELEASE_WL);
  a.goto8('done');
  a.label('notFinishing');
  a.invokeVirtual([1], M_MA_RUN);
  a.label('done');
  a.returnVoid();
  return a.build(2, 1, 1);
}

function buildOnConfigurationChanged(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (this=v0, newConfig=v1), ins=2, outs=2
  a.invokeSuper([0, 1], {
    cls: 'Landroid/app/Activity;',
    name: 'onConfigurationChanged',
    ret: 'V',
    params: ['Landroid/content/res/Configuration;'],
  });
  a.invokeDirect([0], M_MA_ENSURE_AWAKE);
  a.invokeDirect([0], M_MA_HIDE_UI);
  a.returnVoid();
  return a.build(2, 2, 2);
}

function buildOnResume(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (v0, this=v1), ins=1, outs=1
  a.invokeSuper([1], { cls: 'Landroid/app/Activity;', name: 'onResume', ret: 'V', params: [] });
  a.invokeVirtual([1], M_MA_RUN);
  a.label('tryStart');
  a.igetObject(0, 1, F_MA_WEBVIEW);
  a.ifEqz(0, 'tryEnd');
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'onResume', ret: 'V', params: [] });
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'resumeTimers', ret: 'V', params: [] });
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'requestFocus', ret: 'Z', params: [] });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.returnVoid();
  return a.build(2, 1, 1);
}

function buildOnWindowFocusChanged(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (this=v0, hasFocus=v1), ins=2, outs=2
  a.invokeSuper([0, 1], { cls: 'Landroid/app/Activity;', name: 'onWindowFocusChanged', ret: 'V', params: ['Z'] });
  a.invokeVirtual([0], M_MA_RUN);
  a.returnVoid();
  return a.build(2, 2, 2);
}

function buildOnDestroy(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0, v1, v2; this=v3), ins=1, outs=2
  a.invokeDirect([3], M_MA_RELEASE_WL);
  a.label('tryWebStart');
  a.igetObject(0, 3, F_MA_WEBVIEW);
  a.ifEqz(0, 'tryWebEnd');
  a.invokeVirtual([0], { cls: 'Landroid/view/View;', name: 'getParent', ret: 'Landroid/view/ViewParent;', params: [] });
  a.moveResultObject(1);
  a.instanceOf(2, 1, 'Landroid/view/ViewGroup;');
  a.ifEqz(2, 'destroyWeb');
  a.checkCast(1, 'Landroid/view/ViewGroup;');
  a.invokeVirtual([1, 0], { cls: 'Landroid/view/ViewGroup;', name: 'removeView', ret: 'V', params: ['Landroid/view/View;'] });
  a.label('destroyWeb');
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'stopLoading', ret: 'V', params: [] });
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'destroy', ret: 'V', params: [] });
  a.const4(0, 0);
  a.iputObject(0, 3, F_MA_WEBVIEW);
  a.label('tryWebEnd');
  a.goto8('callSuper');
  a.label('catchWeb');
  a.moveException(0);
  a.addTry('tryWebStart', 'tryWebEnd', 'Ljava/lang/Throwable;', 'catchWeb');
  a.label('callSuper');
  a.invokeSuper([3], { cls: 'Landroid/app/Activity;', name: 'onDestroy', ret: 'V', params: [] });
  a.returnVoid();
  return a.build(4, 1, 2);
}

function buildMainActivityRun(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0,v1,v2; this=v3), ins=1, outs=4
  // Guard against running or rescheduling callbacks after Activity is finishing or destroyed
  a.invokeVirtual([3], { cls: 'Landroid/app/Activity;', name: 'isFinishing', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'checkDestroyed');
  a.invokeDirect([3], M_MA_RELEASE_WL);
  a.returnVoid();
  a.label('checkDestroyed');
  a.label('tryDestStart');
  a.invokeVirtual([3], { cls: 'Landroid/app/Activity;', name: 'isDestroyed', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'tryDestEnd');
  a.invokeDirect([3], M_MA_RELEASE_WL);
  a.returnVoid();
  a.label('tryDestEnd');
  a.goto8('runActive');
  a.label('catchDest');
  a.moveException(0);
  a.addTry('tryDestStart', 'tryDestEnd', 'Ljava/lang/Throwable;', 'catchDest');
  a.label('runActive');

  a.invokeDirect([3], M_MA_ENSURE_AWAKE);
  a.invokeDirect([3], M_MA_HIDE_UI);
  a.label('tryStart');
  a.igetObject(0, 3, F_MA_HANDLER);
  a.ifNez(0, 'scheduleLoop');
  a.newInstance(0, 'Landroid/os/Handler;');
  a.invokeStatic([], { cls: 'Landroid/os/Looper;', name: 'getMainLooper', ret: 'Landroid/os/Looper;', params: [] });
  a.moveResultObject(1);
  a.invokeDirect([0, 1], { cls: 'Landroid/os/Handler;', name: '<init>', ret: 'V', params: ['Landroid/os/Looper;'] });
  a.iputObject(0, 3, F_MA_HANDLER);
  a.label('scheduleLoop');
  a.invokeVirtual([0, 3], { cls: 'Landroid/os/Handler;', name: 'removeCallbacks', ret: 'V', params: ['Ljava/lang/Runnable;'] });
  a.constWide32(1, 10000);
  a.invokeVirtual([0, 3, 1, 2], { cls: 'Landroid/os/Handler;', name: 'postDelayed', ret: 'Z', params: ['Ljava/lang/Runnable;', 'J'] });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.returnVoid();
  return a.build(4, 1, 4);
}

function buildRecoverRenderProcess(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=5 (locals v0, v1, v2; this=v3, deadView=v4), ins=2, outs=2
  // Per Android WebView specification, once onRenderProcessGone fires, the old WebView instance
  // cannot be reused with loadUrl(). Safely detach + destroy() it and recreate() the Activity.
  a.label('tryStart');
  a.ifEqz(4, 'clearField');
  a.invokeVirtual([4], { cls: 'Landroid/view/View;', name: 'getParent', ret: 'Landroid/view/ViewParent;', params: [] });
  a.moveResultObject(0);
  a.instanceOf(1, 0, 'Landroid/view/ViewGroup;');
  a.ifEqz(1, 'destroyDead');
  a.checkCast(0, 'Landroid/view/ViewGroup;');
  a.invokeVirtual([0, 4], { cls: 'Landroid/view/ViewGroup;', name: 'removeView', ret: 'V', params: ['Landroid/view/View;'] });
  a.label('destroyDead');
  a.invokeVirtual([4], { cls: 'Landroid/webkit/WebView;', name: 'destroy', ret: 'V', params: [] });
  a.label('clearField');
  a.const4(0, 0);
  a.iputObject(0, 3, F_MA_WEBVIEW);
  a.invokeDirect([3], M_MA_RELEASE_WL);
  a.invokeVirtual([3], { cls: 'Landroid/app/Activity;', name: 'isFinishing', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifNez(0, 'tryEnd');
  a.invokeVirtual([3], { cls: 'Landroid/app/Activity;', name: 'recreate', ret: 'V', params: [] });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.returnVoid();
  return a.build(5, 2, 2);
}

function buildOnBackPressed(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (v0, this=v1), ins=1, outs=1
  a.igetObject(0, 1, F_MA_WEBVIEW);
  a.ifEqz(0, 'done');
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'canGoBack', ret: 'Z', params: [] });
  a.moveResult(0);
  a.ifEqz(0, 'done');
  a.igetObject(0, 1, F_MA_WEBVIEW);
  a.invokeVirtual([0], { cls: 'Landroid/webkit/WebView;', name: 'goBack', ret: 'V', params: [] });
  a.label('done');
  a.returnVoid();
  return a.build(2, 1, 1);
}

function buildBridgeKeepScreenAwake(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (v0, this=v1), ins=1, outs=2
  a.label('tryStart');
  a.igetObject(0, 1, F_BRIDGE_THIS0);
  a.ifEqz(0, 'tryEnd');
  a.invokeVirtual([0, 0], {
    cls: 'Landroid/app/Activity;',
    name: 'runOnUiThread',
    ret: 'V',
    params: ['Ljava/lang/Runnable;'],
  });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.returnVoid();
  return a.build(2, 1, 2);
}

function buildOnRenderProcessGone(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=5 (v0, v1, this=v2, view=v3, detail=v4), ins=3, outs=2
  a.label('tryStart');
  a.igetObject(0, 2, F_MA1_THIS0);
  a.ifEqz(0, 'tryEnd');
  a.invokeVirtual([0, 3], M_MA_RECOVER_RENDERER);
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.const4(0, 1);
  a.returnVal(0);
  return a.build(5, 3, 2);
}

function buildBootReceiverOnReceive(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=5 (v0, v1, this=v2, context=v3, intent=v4), ins=3, outs=3
  a.label('tryStart');
  a.ifEqz(3, 'tryEnd');
  a.newInstance(0, 'Landroid/content/Intent;');
  a.constClass(1, 'Lcom/masjid/tv/MainActivity;');
  a.invokeDirect([0, 3, 1], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Landroid/content/Context;', 'Ljava/lang/Class;'],
  });
  a.constHigh16(1, 0x14000000);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/content/Intent;',
    name: 'addFlags',
    ret: 'Landroid/content/Intent;',
    params: ['I'],
  });
  a.invokeVirtual([3, 0], {
    cls: 'Landroid/content/Context;',
    name: 'startActivity',
    ret: 'V',
    params: ['Landroid/content/Intent;'],
  });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchBlk');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchBlk');
  a.label('done');
  a.returnVoid();
  return a.build(5, 3, 3);
}

// Reads existing code_item preserving exact symbolic refs from old DEX before re-emitting into new DEX
export function parseCodeWithOrigRefs(
  dex: Buffer,
  codeOff: number,
  origStrings: string[],
  origTypes: string[],
  origFields: ParsedFieldRef[],
  origMethods: ParsedMethodRef[]
): { code: ParsedCodeItem; fixups: Fixup[] } {
  const code = parseMethodCode(dex, codeOff, origTypes, origFields, origMethods);
  const fixups: Fixup[] = [];
  let pc = 0;
  while (pc < code.insns.length) {
    const unit = code.insns[pc];
    const op = unit & 0xff;
    const len = getInsnLength(code.insns, pc);
    const spec = OPCODE_TABLE[op];
    if (spec.ref === 'string') {
      if (spec.jumbo) {
        throw new Error('string/jumbo unexpected in MasjidTV DEX');
      }
      fixups.push({ type: 'string', wordIdx: pc + 1, value: origStrings[code.insns[pc + 1]] });
    } else if (spec.ref === 'type') {
      fixups.push({ type: 'type', wordIdx: pc + 1, value: origTypes[code.insns[pc + 1]] });
    } else if (spec.ref === 'field') {
      fixups.push({ type: 'field', wordIdx: pc + 1, value: origFields[code.insns[pc + 1]] });
    } else if (spec.ref === 'method') {
      fixups.push({ type: 'method', wordIdx: pc + 1, value: origMethods[code.insns[pc + 1]] });
    }
    pc += len;
  }
  return { code, fixups };
}

export function rewriteInsnsWithPredicate(
  orig: { code: ParsedCodeItem; fixups: Fixup[] },
  shouldDropInsn: (pc: number, op: number, len: number, fx: Fixup | undefined, oldInsns: number[]) => boolean,
  transformWord?: (pc: number, op: number, len: number, oldInsns: number[]) => number[] | null
): { code: ParsedCodeItem; fixups: Fixup[]; thisReg: number } {
  const oldInsns = [...orig.code.insns];
  const fixupByWord = new Map<number, Fixup>();
  for (const fx of orig.fixups) {
    if ('wordIdx' in fx) {
      fixupByWord.set(fx.wordIdx, fx);
    }
  }

  // First pass: map oldPc -> newPc
  const oldPcToNewPc = new Map<number, number>();
  let pc = 0;
  let newLen = 0;
  while (pc < oldInsns.length) {
    oldPcToNewPc.set(pc, newLen);
    const op = oldInsns[pc] & 0xff;
    const len = getInsnLength(oldInsns, pc);
    const fx = fixupByWord.get(pc + 1);
    if (!shouldDropInsn(pc, op, len, fx, oldInsns)) {
      const transformed = transformWord ? transformWord(pc, op, len, oldInsns) : null;
      newLen += transformed ? transformed.length : len;
    }
    pc += len;
  }
  oldPcToNewPc.set(oldInsns.length, newLen);

  // Second pass: emit and relocate relative branches
  const newInsns: number[] = [];
  const newFixups: Fixup[] = [];
  pc = 0;
  while (pc < oldInsns.length) {
    const unit = oldInsns[pc];
    const op = unit & 0xff;
    const len = getInsnLength(oldInsns, pc);
    const fx = fixupByWord.get(pc + 1);
    if (shouldDropInsn(pc, op, len, fx, oldInsns)) {
      pc += len;
      continue;
    }
    const outBase = newInsns.length;
    const transformed = transformWord ? transformWord(pc, op, len, oldInsns) : null;
    if (transformed) {
      newInsns.push(...transformed);
    } else {
      for (let k = 0; k < len; k++) {
        newInsns.push(oldInsns[pc + k]);
        const subFx = fixupByWord.get(pc + k);
        if (subFx && 'wordIdx' in subFx) {
          newFixups.push({ ...subFx, wordIdx: outBase + k });
        }
      }
      if (op === 0x28) {
        const oldOff = ((unit >> 8) << 24) >> 24;
        const targetNewPc = oldPcToNewPc.get(pc + oldOff);
        if (targetNewPc === undefined) throw new Error(`Cannot relocate goto8 from ${pc}`);
        newInsns[outBase] = (((targetNewPc - outBase) & 0xff) << 8) | 0x28;
      } else if (op === 0x29 || (op >= 0x32 && op <= 0x3d)) {
        const oldOff = (oldInsns[pc + 1] << 16) >> 16;
        const targetNewPc = oldPcToNewPc.get(pc + oldOff);
        if (targetNewPc === undefined) throw new Error(`Cannot relocate branch from ${pc} to ${pc + oldOff}`);
        newInsns[outBase + 1] = (targetNewPc - outBase) & 0xffff;
      }
    }
    pc += len;
  }

  return {
    code: {
      registersSize: orig.code.registersSize,
      insSize: orig.code.insSize,
      outsSize: orig.code.outsSize,
      insns: newInsns,
      tries: orig.code.tries,
      remapped: true,
    },
    fixups: newFixups,
    thisReg: orig.code.registersSize - orig.code.insSize,
  };
}

// =============================================================================
// Shared Android WebView File Upload Chooser (PPT/PPTX + Images in Presentation Mode)
// Enables <input type="file"> inside Android WebView via WebChromeClient.onShowFileChooser
// + Activity.onActivityResult (supporting both single file and multi-select ClipData).
// =============================================================================
export function buildFileChooserClientInit(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=2 (this=v0, activity=v1), ins=2, outs=1
  a.invokeDirect([0], {
    cls: 'Landroid/webkit/WebChromeClient;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.iputObject(1, 0, F_FCC_THIS0);
  a.returnVoid();
  return a.build(2, 2, 1);
}

export function buildFileChooserOnShowFileChooser(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=9 (locals v0..v4; params this=v5, webView=v6, callback=v7, params=v8), ins=4, outs=3
  a.label('tryStart');
  a.igetObject(0, 5, F_FCC_THIS0); // v0 = MainActivity
  a.ifEqz(0, 'retFalse');

  // Cancel any previous unfulfilled callback so WebView never deadlocks on subsequent taps
  a.igetObject(1, 0, F_MA_FILE_UPLOAD_CALLBACK);
  a.ifEqz(1, 'storeCb');
  a.const4(2, 0);
  a.invokeInterface([1, 2], {
    cls: 'Landroid/webkit/ValueCallback;',
    name: 'onReceiveValue',
    ret: 'V',
    params: ['Ljava/lang/Object;'],
  });

  a.label('storeCb');
  a.iputObject(7, 0, F_MA_FILE_UPLOAD_CALLBACK);

  // Intent intent = new Intent("android.intent.action.GET_CONTENT")
  a.newInstance(1, 'Landroid/content/Intent;');
  a.constString(2, 'android.intent.action.GET_CONTENT');
  a.invokeDirect([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;'],
  });
  a.constString(2, 'android.intent.category.OPENABLE');
  a.invokeVirtual([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: 'addCategory',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;'],
  });
  // Always grant read URI permission so Android 10-15 OEM photo/document pickers never return unreadable content:// URIs
  a.const4(2, 1); // Intent.FLAG_GRANT_READ_URI_PERMISSION = 0x1
  a.invokeVirtual([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: 'addFlags',
    ret: 'Landroid/content/Intent;',
    params: ['I'],
  });
  // Smart MIME selection: use "image/*" when <input accept="image/*"> (opens Gallery directly),
  // otherwise "*/*" so Android OEM pickers never grey out .ppt/.pptx/HEIC/AVIF/any image.
  a.constString(2, '*/*');
  a.ifEqz(8, 'applyType');
  a.invokeVirtual([8], {
    cls: 'Landroid/webkit/WebChromeClient$FileChooserParams;',
    name: 'getAcceptTypes',
    ret: '[Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(3);
  a.ifEqz(3, 'applyType');
  a.arrayLength(4, 3);
  a.ifLez(4, 'applyType');
  a.const4(4, 0);
  a.agetObject(3, 3, 4);
  a.ifEqz(3, 'applyType');
  a.constString(4, 'image/*');
  a.invokeVirtual([4, 3], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(4);
  a.ifEqz(4, 'applyType');
  a.constString(2, 'image/*');
  a.label('applyType');
  a.invokeVirtual([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: 'setType',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;'],
  });
  a.constString(2, 'android.intent.extra.ALLOW_MULTIPLE');
  a.const4(3, 1);
  a.invokeVirtual([1, 2, 3], {
    cls: 'Landroid/content/Intent;',
    name: 'putExtra',
    ret: 'Landroid/content/Intent;',
    params: ['Ljava/lang/String;', 'Z'],
  });
  a.constString(2, 'Select File');
  a.invokeStatic([1, 2], {
    cls: 'Landroid/content/Intent;',
    name: 'createChooser',
    ret: 'Landroid/content/Intent;',
    params: ['Landroid/content/Intent;', 'Ljava/lang/CharSequence;'],
  });
  a.moveResultObject(2);
  a.const16(3, 1001);
  a.invokeVirtual([0, 2, 3], {
    cls: 'Landroid/app/Activity;',
    name: 'startActivityForResult',
    ret: 'V',
    params: ['Landroid/content/Intent;', 'I'],
  });
  a.const4(4, 1);
  a.returnVal(4);
  a.label('tryEnd');

  a.label('catchAll');
  a.moveException(1);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');
  a.igetObject(0, 5, F_FCC_THIS0);
  a.ifEqz(0, 'retFalse');
  a.const4(2, 0);
  a.iputObject(2, 0, F_MA_FILE_UPLOAD_CALLBACK);

  a.label('retFalse');
  a.const4(4, 0);
  a.returnVal(4);
  return a.build(9, 4, 3);
}

/**
 * Overrides WebChromeClient.getDefaultVideoPoster() to return a 1x1 transparent ARGB_8888 Bitmap.
 * Prevents Android WebView from flashing its built-in gray video play icon before <video> frames decode.
 */
export function buildFileChooserGetDefaultVideoPoster(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0, v1, v2; this=v3), ins=1, outs=3
  a.label('tryStart');
  a.const4(0, 1); // width = 1
  a.const4(1, 1); // height = 1
  a.sgetObject(2, {
    cls: 'Landroid/graphics/Bitmap$Config;',
    name: 'ARGB_8888',
    type: 'Landroid/graphics/Bitmap$Config;',
  });
  a.invokeStatic([0, 1, 2], {
    cls: 'Landroid/graphics/Bitmap;',
    name: 'createBitmap',
    ret: 'Landroid/graphics/Bitmap;',
    params: ['I', 'I', 'Landroid/graphics/Bitmap$Config;'],
  });
  a.moveResultObject(0);
  a.returnObject(0);
  a.label('tryEnd');

  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');
  a.const4(0, 0);
  a.returnObject(0);
  return a.build(4, 1, 3);
}

export function buildMainActivityAttachFileChooser(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=3 (locals v0, v1; this=v2), ins=1, outs=2
  a.label('tryStart');
  a.igetObject(0, 2, F_MA_WEBVIEW);
  a.ifEqz(0, 'tryEnd');
  a.newInstance(1, 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;');
  a.invokeDirect([1, 2], {
    cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
    name: '<init>',
    ret: 'V',
    params: ['Lcom/masjid/tv/MainActivity;'],
  });
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/webkit/WebView;',
    name: 'setWebChromeClient',
    ret: 'V',
    params: ['Landroid/webkit/WebChromeClient;'],
  });
  a.label('tryEnd');
  a.goto8('done');
  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');
  a.label('done');
  a.returnVoid();
  return a.build(3, 1, 2);
}

export function buildMainActivityOnActivityResult(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=10 (locals v0..v5; params this=v6, requestCode=v7, resultCode=v8, data=v9), ins=4, outs=4
  a.invokeSuper([6, 7, 8, 9], {
    cls: 'Landroid/app/Activity;',
    name: 'onActivityResult',
    ret: 'V',
    params: ['I', 'I', 'Landroid/content/Intent;'],
  });

  a.const16(0, 1001);
  a.ifNe(7, 0, 'done');

  a.igetObject(0, 6, F_MA_FILE_UPLOAD_CALLBACK); // v0 = callback
  a.ifEqz(0, 'done');
  a.const4(1, 0); // v1 = null (also clears field & serves as default Uri[] results = null)
  a.iputObject(1, 6, F_MA_FILE_UPLOAD_CALLBACK);

  a.label('tryStart');
  a.const4(2, -1); // Activity.RESULT_OK == -1
  a.ifNe(8, 2, 'deliver');
  a.ifEqz(9, 'deliver');

  // Check multi-select ClipData first
  a.invokeVirtual([9], {
    cls: 'Landroid/content/Intent;',
    name: 'getClipData',
    ret: 'Landroid/content/ClipData;',
    params: [],
  });
  a.moveResultObject(2); // v2 = clipData
  a.ifEqz(2, 'checkSingle');
  a.invokeVirtual([2], {
    cls: 'Landroid/content/ClipData;',
    name: 'getItemCount',
    ret: 'I',
    params: [],
  });
  a.moveResult(3); // v3 = count
  a.ifLez(3, 'checkSingle');
  a.newArray(1, 3, '[Landroid/net/Uri;'); // v1 = new Uri[count]
  a.const4(4, 0); // v4 = i = 0
  a.label('clipLoop');
  a.ifGe(4, 3, 'deliver');
  a.invokeVirtual([2, 4], {
    cls: 'Landroid/content/ClipData;',
    name: 'getItemAt',
    ret: 'Landroid/content/ClipData$Item;',
    params: ['I'],
  });
  a.moveResultObject(5);
  a.ifEqz(5, 'clipNext');
  a.invokeVirtual([5], {
    cls: 'Landroid/content/ClipData$Item;',
    name: 'getUri',
    ret: 'Landroid/net/Uri;',
    params: [],
  });
  a.moveResultObject(5);
  a.aputObject(5, 1, 4);
  a.label('clipNext');
  a.addIntLit8(4, 4, 1);
  a.goto8('clipLoop');

  // Single file selection via data.getData()
  a.label('checkSingle');
  a.invokeVirtual([9], {
    cls: 'Landroid/content/Intent;',
    name: 'getData',
    ret: 'Landroid/net/Uri;',
    params: [],
  });
  a.moveResultObject(3); // v3 = uri
  a.ifEqz(3, 'deliver');
  a.const4(4, 1);
  a.newArray(1, 4, '[Landroid/net/Uri;'); // v1 = new Uri[1]
  a.const4(4, 0);
  a.aputObject(3, 1, 4);

  a.label('deliver');
  a.invokeInterface([0, 1], {
    cls: 'Landroid/webkit/ValueCallback;',
    name: 'onReceiveValue',
    ret: 'V',
    params: ['Ljava/lang/Object;'],
  });
  a.label('tryEnd');
  a.goto8('done');

  a.label('catchAll');
  a.moveException(2);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');

  a.label('done');
  a.returnVoid();
  return a.build(10, 4, 4);
}

function buildTvGetMimeType(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=4 (locals v0, v1; params this=v2, path=v3), ins=2, outs=2
  a.ifEqz(3, 'retDefault');
  a.invokeVirtual([3], {
    cls: 'Ljava/lang/String;',
    name: 'toLowerCase',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(0); // v0 = lower

  const pairs: Array<[string, string]> = [
    ['.html', 'text/html'],
    ['.js', 'application/javascript'],
    ['.css', 'text/css'],
    ['.jpg', 'image/jpeg'],
    ['.jpeg', 'image/jpeg'],
    ['.png', 'image/png'],
    ['.webp', 'image/webp'],
    ['.svg', 'image/svg+xml'],
    ['.mp4', 'video/mp4'],
    ['.woff2', 'font/woff2'],
    ['.woff', 'font/woff'],
    ['.ttf', 'font/ttf'],
    ['.mp3', 'audio/mpeg'],
    ['.wav', 'audio/wav'],
    ['.json', 'application/json'],
  ];

  pairs.forEach(([ext, mime], idx) => {
    const nextLbl = `chk_${idx + 1}`;
    a.label(`chk_${idx}`);
    a.constString(1, ext);
    a.invokeVirtual([0, 1], {
      cls: 'Ljava/lang/String;',
      name: 'endsWith',
      ret: 'Z',
      params: ['Ljava/lang/String;'],
    });
    a.moveResult(1);
    a.ifEqz(1, nextLbl);
    a.constString(1, mime);
    a.returnObject(1);
  });

  a.label(`chk_${pairs.length}`);
  a.label('retDefault');
  a.constString(1, 'application/octet-stream');
  a.returnObject(1);
  return a.build(4, 2, 2);
}

function buildTvInterceptLocalAsset(): { code: ParsedCodeItem; extraRefs: Fixup[] } {
  const a = new DalvikAsm();
  // regs=6 (locals v0..v3; params this=v4, url=v5), ins=2, outs=4
  // Skip .mp4 so Android WebView streams uncompressed splash-intro.mp4 natively via AssetFileDescriptor (full Range/seek support)
  a.ifEqz(5, 'retNull');
  a.label('tryStart');
  a.invokeVirtual([5], {
    cls: 'Ljava/lang/String;',
    name: 'toLowerCase',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(0);
  a.constString(1, '.mp4');
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/String;',
    name: 'endsWith',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(0);
  a.ifNez(0, 'retNull');

  a.invokeStatic([5], {
    cls: 'Landroid/net/Uri;',
    name: 'parse',
    ret: 'Landroid/net/Uri;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(0); // v0 = uri
  a.invokeVirtual([0], {
    cls: 'Landroid/net/Uri;',
    name: 'getScheme',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(1); // v1 = scheme
  a.invokeVirtual([0], {
    cls: 'Landroid/net/Uri;',
    name: 'getPath',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(0); // v0 = path
  a.ifEqz(0, 'retNull');

  a.constString(2, 'file');
  a.invokeVirtual([2, 1], {
    cls: 'Ljava/lang/String;',
    name: 'equals',
    ret: 'Z',
    params: ['Ljava/lang/Object;'],
  });
  a.moveResult(2);
  a.ifEqz(2, 'retNull');

  // Check /android_asset/
  a.constString(1, '/android_asset/');
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/String;',
    name: 'startsWith',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(2);
  a.ifEqz(2, 'chkAssets');
  a.const16(1, 15); // "/android_asset/".length()
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/String;',
    name: 'substring',
    ret: 'Ljava/lang/String;',
    params: ['I'],
  });
  a.moveResultObject(1); // v1 = assetPath
  a.goto8('openAsset');

  a.label('chkAssets');
  a.constString(1, '/assets/');
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/String;',
    name: 'startsWith',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(2);
  a.ifNez(2, 'prefixWww');
  a.constString(1, '/fonts/');
  a.invokeVirtual([0, 1], {
    cls: 'Ljava/lang/String;',
    name: 'startsWith',
    ret: 'Z',
    params: ['Ljava/lang/String;'],
  });
  a.moveResult(2);
  a.ifEqz(2, 'retNull');

  a.label('prefixWww');
  a.newInstance(1, 'Ljava/lang/StringBuilder;');
  a.invokeDirect([1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: '<init>',
    ret: 'V',
    params: [],
  });
  a.constString(2, 'www');
  a.invokeVirtual([1, 2], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([1, 0], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'append',
    ret: 'Ljava/lang/StringBuilder;',
    params: ['Ljava/lang/String;'],
  });
  a.invokeVirtual([1], {
    cls: 'Ljava/lang/StringBuilder;',
    name: 'toString',
    ret: 'Ljava/lang/String;',
    params: [],
  });
  a.moveResultObject(1); // v1 = "www" + path

  a.label('openAsset');
  a.invokeVirtual([4], {
    cls: 'Lcom/masjid/tv/MainActivity;',
    name: 'getAssets',
    ret: 'Landroid/content/res/AssetManager;',
    params: [],
  });
  a.moveResultObject(0);
  a.invokeVirtual([0, 1], {
    cls: 'Landroid/content/res/AssetManager;',
    name: 'open',
    ret: 'Ljava/io/InputStream;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(0); // v0 = is
  a.invokeDirect([4, 1], {
    cls: 'Lcom/masjid/tv/MainActivity;',
    name: 'getMimeType',
    ret: 'Ljava/lang/String;',
    params: ['Ljava/lang/String;'],
  });
  a.moveResultObject(1); // v1 = mime
  a.constString(2, 'UTF-8');
  a.newInstance(3, 'Landroid/webkit/WebResourceResponse;');
  a.invokeDirect([3, 1, 2, 0], {
    cls: 'Landroid/webkit/WebResourceResponse;',
    name: '<init>',
    ret: 'V',
    params: ['Ljava/lang/String;', 'Ljava/lang/String;', 'Ljava/io/InputStream;'],
  });
  a.returnObject(3);
  a.label('tryEnd');

  a.label('catchAll');
  a.moveException(0);
  a.addTry('tryStart', 'tryEnd', 'Ljava/lang/Throwable;', 'catchAll');

  a.label('retNull');
  a.const4(0, 0);
  a.returnObject(0);
  return a.build(6, 2, 4);
}

function upgradeMainActivityOnCreate(
  orig: { code: ParsedCodeItem; fixups: Fixup[] }
): { code: ParsedCodeItem; fixups: Fixup[] } {
  // Rewrite existing MainActivity.onCreate:
  // 1. Set window flags to 0x01680480 (keeps screen on + fullscreen + turn screen on + show when locked + dismiss keyguard + hardware accel)
  // 2. Strip any mobile scheduleAlarm / requestPermissions calls and NOP padding in TV APK
  // 3. Attach FileChooserChromeClient + invoke run() before returning
  const rewritten = rewriteInsnsWithPredicate(
    orig,
    (_pc, op, _len, fx) => {
      if (op === 0x00 || op === 0x0e) return true;
      if (
        fx &&
        fx.type === 'method' &&
        ((fx.value.cls === 'Lcom/masjid/tv/BootReceiver;' && fx.value.name === 'scheduleAlarm') ||
          (fx.value.cls === 'Lcom/masjid/tv/MainActivity;' && fx.value.name === 'requestPermissions') ||
          (fx.value.cls === 'Lcom/masjid/tv/MainActivity;' &&
            (fx.value.name === 'ensureKeepScreenAwake' ||
              fx.value.name === 'hideSystemUI' ||
              fx.value.name === 'run' ||
              fx.value.name === 'attachFileChooserClient')))
      ) {
        return true;
      }
      return false;
    },
    (_pc, op, len, oldInsns) => {
      if (op === 0x14 && len === 3) {
        const val32 = (oldInsns[_pc + 1] | (oldInsns[_pc + 2] << 16)) >>> 0;
        if (val32 === 0x01000080 || val32 === 0x01280480 || val32 === 0x01680480) {
          return [oldInsns[_pc], 0x0480, 0x0168];
        }
      }
      return null;
    }
  );

  const newInsns = [...rewritten.code.insns];
  const newFixups = [...rewritten.fixups];
  const thisReg = rewritten.thisReg;

  const idxAttach = newInsns.length + 1;
  newInsns.push(0x1070, 0, thisReg & 0xf); // invoke-direct {this}, MainActivity.attachFileChooserClient()V
  newFixups.push({ type: 'method', wordIdx: idxAttach, value: M_MA_ATTACH_FILE_CHOOSER });

  const idxRun = newInsns.length + 1;
  newInsns.push(0x106e, 0, thisReg & 0xf); // invoke-virtual {this}, MainActivity.run()
  newFixups.push({ type: 'method', wordIdx: idxRun, value: M_MA_RUN });

  newInsns.push(0x000e); // return-void

  return {
    code: {
      registersSize: rewritten.code.registersSize,
      insSize: rewritten.code.insSize,
      outsSize: Math.max(rewritten.code.outsSize, 3),
      insns: newInsns,
      tries: [],
      remapped: true,
    },
    fixups: newFixups,
  };
}

export function upgradeTvDexKeepAwake(inputDex: Buffer): Buffer {
  // Parse input DEX raw tables
  const origStrCnt = inputDex.readUInt32LE(56);
  const origStrOff = inputDex.readUInt32LE(60);
  const origStrings: string[] = [];
  for (let i = 0; i < origStrCnt; i++) {
    const o = inputDex.readUInt32LE(origStrOff + i * 4);
    const u = readUleb128(inputDex, o);
    origStrings.push(inputDex.subarray(u.next, inputDex.indexOf(0, u.next)).toString('utf8'));
  }

  const origTypeCnt = inputDex.readUInt32LE(64);
  const origTypeOff = inputDex.readUInt32LE(68);
  const origTypes: string[] = [];
  for (let i = 0; i < origTypeCnt; i++) {
    origTypes.push(origStrings[inputDex.readUInt32LE(origTypeOff + i * 4)]);
  }

  const origProtoCnt = inputDex.readUInt32LE(72);
  const origProtoOff = inputDex.readUInt32LE(76);
  const origProtos: ParsedProtoKey[] = [];
  for (let i = 0; i < origProtoCnt; i++) {
    const rIdx = inputDex.readUInt32LE(origProtoOff + i * 12 + 4);
    const pOff = inputDex.readUInt32LE(origProtoOff + i * 12 + 8);
    const params: string[] = [];
    if (pOff !== 0) {
      const plen = inputDex.readUInt32LE(pOff);
      for (let j = 0; j < plen; j++) params.push(origTypes[inputDex.readUInt16LE(pOff + 4 + j * 2)]);
    }
    origProtos.push({ ret: origTypes[rIdx], params });
  }

  const origFieldCnt = inputDex.readUInt32LE(80);
  const origFieldOff = inputDex.readUInt32LE(84);
  const origFields: ParsedFieldRef[] = [];
  for (let i = 0; i < origFieldCnt; i++) {
    const c = origTypes[inputDex.readUInt16LE(origFieldOff + i * 8)];
    const t = origTypes[inputDex.readUInt16LE(origFieldOff + i * 8 + 2)];
    const n = origStrings[inputDex.readUInt32LE(origFieldOff + i * 8 + 4)];
    origFields.push({ cls: c, type: t, name: n });
  }

  const origMethCnt = inputDex.readUInt32LE(88);
  const origMethOff = inputDex.readUInt32LE(92);
  const origMethods: ParsedMethodRef[] = [];
  for (let i = 0; i < origMethCnt; i++) {
    const c = origTypes[inputDex.readUInt16LE(origMethOff + i * 8)];
    const p = origProtos[inputDex.readUInt16LE(origMethOff + i * 8 + 2)];
    const n = origStrings[inputDex.readUInt32LE(origMethOff + i * 8 + 4)];
    origMethods.push({ cls: c, name: n, ret: p.ret, params: p.params });
  }

  // Parse every class definition & its code + fixups
  interface InternalFieldDef {
    field: ParsedFieldRef;
    accessFlags: number;
  }
  interface InternalMethodDef {
    method: ParsedMethodRef;
    accessFlags: number;
    code: ParsedCodeItem | null;
    fixups: Fixup[];
    annotations: string[];
  }
  interface InternalClassDef {
    cls: string;
    accessFlags: number;
    superCls: string | null;
    interfaces: string[];
    sourceFile: string | null;
    staticFields: InternalFieldDef[];
    instanceFields: InternalFieldDef[];
    directMethods: InternalMethodDef[];
    virtualMethods: InternalMethodDef[];
  }

  const origClsCnt = inputDex.readUInt32LE(96);
  const origClsOff = inputDex.readUInt32LE(100);
  const classes: InternalClassDef[] = [];

  for (let i = 0; i < origClsCnt; i++) {
    const base = origClsOff + i * 32;
    const cIdx = inputDex.readUInt32LE(base);
    const acc = inputDex.readUInt32LE(base + 4);
    const scIdx = inputDex.readUInt32LE(base + 8);
    const ifOff = inputDex.readUInt32LE(base + 12);
    const sfIdx = inputDex.readUInt32LE(base + 16);
    const annOff = inputDex.readUInt32LE(base + 20);
    const cdOff = inputDex.readUInt32LE(base + 24);

    const interfaces: string[] = [];
    if (ifOff !== 0) {
      const ilen = inputDex.readUInt32LE(ifOff);
      for (let j = 0; j < ilen; j++) interfaces.push(origTypes[inputDex.readUInt16LE(ifOff + 4 + j * 2)]);
    }

    const methodAnns = new Map<number, string[]>();
    if (annOff !== 0) {
      const mAnnCnt = inputDex.readUInt32LE(annOff + 8);
      for (let j = 0; j < mAnnCnt; j++) {
        const midx = inputDex.readUInt32LE(annOff + 16 + j * 8);
        const setOff = inputDex.readUInt32LE(annOff + 16 + j * 8 + 4);
        const setSz = inputDex.readUInt32LE(setOff);
        const annTypes: string[] = [];
        for (let k = 0; k < setSz; k++) {
          const itemOff = inputDex.readUInt32LE(setOff + 4 + k * 4);
          annTypes.push(origTypes[readUleb128(inputDex, itemOff + 1).value]);
        }
        methodAnns.set(midx, annTypes);
      }
    }

    const staticFields: InternalFieldDef[] = [];
    const instanceFields: InternalFieldDef[] = [];
    const directMethods: InternalMethodDef[] = [];
    const virtualMethods: InternalMethodDef[] = [];

    if (cdOff !== 0) {
      let p = cdOff;
      const sfCnt = readUleb128(inputDex, p); p = sfCnt.next;
      const ifCnt = readUleb128(inputDex, p); p = ifCnt.next;
      const dmCnt = readUleb128(inputDex, p); p = dmCnt.next;
      const vmCnt = readUleb128(inputDex, p); p = vmCnt.next;

      let curField = 0;
      for (let j = 0; j < sfCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        p = a.next;
        curField += d.value;
        staticFields.push({ field: origFields[curField], accessFlags: a.value });
      }
      curField = 0;
      for (let j = 0; j < ifCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        p = a.next;
        curField += d.value;
        instanceFields.push({ field: origFields[curField], accessFlags: a.value });
      }
      let curMethod = 0;
      for (let j = 0; j < dmCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        const co = readUleb128(inputDex, a.next);
        p = co.next;
        curMethod += d.value;
        let code: ParsedCodeItem | null = null;
        let fixups: Fixup[] = [];
        if (co.value !== 0) {
          const parsed = parseCodeWithOrigRefs(inputDex, co.value, origStrings, origTypes, origFields, origMethods);
          code = parsed.code;
          fixups = parsed.fixups;
        }
        directMethods.push({
          method: origMethods[curMethod],
          accessFlags: a.value,
          code,
          fixups,
          annotations: methodAnns.get(curMethod) || [],
        });
      }
      curMethod = 0;
      for (let j = 0; j < vmCnt.value; j++) {
        const d = readUleb128(inputDex, p);
        const a = readUleb128(inputDex, d.next);
        const co = readUleb128(inputDex, a.next);
        p = co.next;
        curMethod += d.value;
        let code: ParsedCodeItem | null = null;
        let fixups: Fixup[] = [];
        if (co.value !== 0) {
          const parsed = parseCodeWithOrigRefs(inputDex, co.value, origStrings, origTypes, origFields, origMethods);
          code = parsed.code;
          fixups = parsed.fixups;
        }
        virtualMethods.push({
          method: origMethods[curMethod],
          accessFlags: a.value,
          code,
          fixups,
          annotations: methodAnns.get(curMethod) || [],
        });
      }
    }

    classes.push({
      cls: origTypes[cIdx],
      accessFlags: acc,
      superCls: scIdx === 0xffffffff ? null : origTypes[scIdx],
      interfaces,
      sourceFile: sfIdx === 0xffffffff ? null : origStrings[sfIdx],
      staticFields,
      instanceFields,
      directMethods,
      virtualMethods,
    });
  }

  // Normalize / strip any unused template fields from unpatched string list aren't necessary—we collect ALL symbols fresh from the final classes + remaining needed refs!
  const upsertMethod = (list: InternalMethodDef[], entry: InternalMethodDef) => {
    const sigMatch = (m: InternalMethodDef) =>
      m.method.name === entry.method.name &&
      m.method.ret === entry.method.ret &&
      m.method.params.length === entry.method.params.length &&
      m.method.params.every((p, idx) => p === entry.method.params[idx]);
    const idx = list.findIndex(sigMatch);
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
  };
  const upsertField = (list: InternalFieldDef[], entry: InternalFieldDef) => {
    const idx = list.findIndex((f) => f.field.name === entry.field.name && f.field.type === entry.field.type);
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
  };

  // 1. Upgrade BootReceiver
  const bootCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/BootReceiver;');
  if (bootCls) {
    const builtBoot = buildBootReceiverOnReceive();
    upsertMethod(bootCls.virtualMethods, {
      method: {
        cls: 'Lcom/masjid/tv/BootReceiver;',
        name: 'onReceive',
        ret: 'V',
        params: ['Landroid/content/Context;', 'Landroid/content/Intent;'],
      },
      accessFlags: 0x1,
      code: builtBoot.code,
      fixups: builtBoot.extraRefs,
      annotations: [],
    });
  }

  // 2. Upgrade MainActivity
  const maCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
  if (!maCls) throw new Error('MainActivity not found in TV classes.dex');
  if (!maCls.interfaces.includes('Ljava/lang/Runnable;')) {
    maCls.interfaces.push('Ljava/lang/Runnable;');
  }
  upsertField(maCls.instanceFields, {
    field: F_MA_WAKELOCK,
    accessFlags: 0x2, // private
  });
  upsertField(maCls.instanceFields, {
    field: F_MA_PULSE_WAKELOCK,
    accessFlags: 0x2, // private
  });
  upsertField(maCls.instanceFields, {
    field: F_MA_CPU_WAKELOCK,
    accessFlags: 0x2, // private
  });
  upsertField(maCls.instanceFields, {
    field: F_MA_HANDLER,
    accessFlags: 0x2, // private
  });
  upsertField(maCls.instanceFields, {
    field: F_MA_MEDIA_SESSION,
    accessFlags: 0x2, // private
  });
  upsertField(maCls.instanceFields, {
    field: F_MA_FILE_UPLOAD_CALLBACK,
    accessFlags: 0x1, // public
  });

  const builtEnsure = buildEnsureKeepScreenAwake();
  upsertMethod(maCls.directMethods, {
    method: M_MA_ENSURE_AWAKE,
    accessFlags: 0x2, // private
    code: builtEnsure.code,
    fixups: builtEnsure.extraRefs,
    annotations: [],
  });

  const builtRelease = buildReleaseWakeLock();
  upsertMethod(maCls.directMethods, {
    method: M_MA_RELEASE_WL,
    accessFlags: 0x2, // private
    code: builtRelease.code,
    fixups: builtRelease.extraRefs,
    annotations: [],
  });

  const builtHide = buildHideSystemUI();
  upsertMethod(maCls.directMethods, {
    method: M_MA_HIDE_UI,
    accessFlags: 0x2, // private
    code: builtHide.code,
    fixups: builtHide.extraRefs,
    annotations: [],
  });

  const builtMime = buildTvGetMimeType();
  upsertMethod(maCls.directMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity;',
      name: 'getMimeType',
      ret: 'Ljava/lang/String;',
      params: ['Ljava/lang/String;'],
    },
    accessFlags: 0x2, // private
    code: builtMime.code,
    fixups: builtMime.extraRefs,
    annotations: [],
  });

  const builtIntercept = buildTvInterceptLocalAsset();
  upsertMethod(maCls.directMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity;',
      name: 'interceptLocalAsset',
      ret: 'Landroid/webkit/WebResourceResponse;',
      params: ['Ljava/lang/String;'],
    },
    accessFlags: 0x2, // private
    code: builtIntercept.code,
    fixups: builtIntercept.extraRefs,
    annotations: [],
  });

  const builtAttachFc = buildMainActivityAttachFileChooser();
  upsertMethod(maCls.directMethods, {
    method: M_MA_ATTACH_FILE_CHOOSER,
    accessFlags: 0x2, // private
    code: builtAttachFc.code,
    fixups: builtAttachFc.extraRefs,
    annotations: [],
  });

  const onCreateEntry = maCls.virtualMethods.find(
    (m) => m.method.name === 'onCreate' && m.method.params[0] === 'Landroid/os/Bundle;'
  );
  if (!onCreateEntry || !onCreateEntry.code) throw new Error('MainActivity.onCreate not found');
  const upgradedOnCreate = upgradeMainActivityOnCreate({ code: onCreateEntry.code, fixups: onCreateEntry.fixups });
  onCreateEntry.code = upgradedOnCreate.code;
  onCreateEntry.fixups = upgradedOnCreate.fixups;

  const builtOnActivityResult = buildMainActivityOnActivityResult();
  upsertMethod(maCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity;',
      name: 'onActivityResult',
      ret: 'V',
      params: ['I', 'I', 'Landroid/content/Intent;'],
    },
    accessFlags: 0x4, // protected
    code: builtOnActivityResult.code,
    fixups: builtOnActivityResult.extraRefs,
    annotations: [],
  });

  const builtOnStart = buildLifecycleForward('onStart', 'acquire');
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onStart', ret: 'V', params: [] },
    accessFlags: 0x4, // protected
    code: builtOnStart.code,
    fixups: builtOnStart.extraRefs,
    annotations: [],
  });

  const builtOnResume = buildOnResume();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onResume', ret: 'V', params: [] },
    accessFlags: 0x4,
    code: builtOnResume.code,
    fixups: builtOnResume.extraRefs,
    annotations: [],
  });

  const builtOnPause = buildLifecycleForward('onPause', 'acquire');
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onPause', ret: 'V', params: [] },
    accessFlags: 0x4,
    code: builtOnPause.code,
    fixups: builtOnPause.extraRefs,
    annotations: [],
  });

  const builtOnStop = buildOnStop();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onStop', ret: 'V', params: [] },
    accessFlags: 0x4,
    code: builtOnStop.code,
    fixups: builtOnStop.extraRefs,
    annotations: [],
  });

  const builtOnDestroy = buildOnDestroy();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onDestroy', ret: 'V', params: [] },
    accessFlags: 0x4,
    code: builtOnDestroy.code,
    fixups: builtOnDestroy.extraRefs,
    annotations: [],
  });

  const builtOnUserInteraction = buildLifecycleForward('onUserInteraction', 'keep');
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onUserInteraction', ret: 'V', params: [] },
    accessFlags: 0x1,
    code: builtOnUserInteraction.code,
    fixups: builtOnUserInteraction.extraRefs,
    annotations: [],
  });

  const builtOnFocus = buildOnWindowFocusChanged();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onWindowFocusChanged', ret: 'V', params: ['Z'] },
    accessFlags: 0x1,
    code: builtOnFocus.code,
    fixups: builtOnFocus.extraRefs,
    annotations: [],
  });

  const builtOnConfigChanged = buildOnConfigurationChanged();
  upsertMethod(maCls.virtualMethods, {
    method: {
      cls: 'Lcom/masjid/tv/MainActivity;',
      name: 'onConfigurationChanged',
      ret: 'V',
      params: ['Landroid/content/res/Configuration;'],
    },
    accessFlags: 0x1,
    code: builtOnConfigChanged.code,
    fixups: builtOnConfigChanged.extraRefs,
    annotations: [],
  });

  const builtRun = buildMainActivityRun();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'run', ret: 'V', params: [] },
    accessFlags: 0x1,
    code: builtRun.code,
    fixups: builtRun.extraRefs,
    annotations: [],
  });

  const builtRecoverRenderer = buildRecoverRenderProcess();
  upsertMethod(maCls.virtualMethods, {
    method: M_MA_RECOVER_RENDERER,
    accessFlags: 0x1,
    code: builtRecoverRenderer.code,
    fixups: builtRecoverRenderer.extraRefs,
    annotations: [],
  });

  const builtBack = buildOnBackPressed();
  upsertMethod(maCls.virtualMethods, {
    method: { cls: 'Lcom/masjid/tv/MainActivity;', name: 'onBackPressed', ret: 'V', params: [] },
    accessFlags: 0x1,
    code: builtBack.code,
    fixups: builtBack.extraRefs,
    annotations: [],
  });

  // 3. Upgrade MainActivity$1 (WebViewClient.onRenderProcessGone auto-recovery)
  const wvcCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$1;');
  if (wvcCls) {
    const builtRpg = buildOnRenderProcessGone();
    upsertMethod(wvcCls.virtualMethods, {
      method: {
        cls: 'Lcom/masjid/tv/MainActivity$1;',
        name: 'onRenderProcessGone',
        ret: 'Z',
        params: ['Landroid/webkit/WebView;', 'Landroid/webkit/RenderProcessGoneDetail;'],
      },
      accessFlags: 0x1,
      code: builtRpg.code,
      fixups: builtRpg.extraRefs,
      annotations: [],
    });
  }

  // 4. Upgrade MainActivity$AndroidStorageBridge (add @JavascriptInterface keepScreenAwake() and preserve SharedPreferences)
  const bridgeCls = classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;');
  if (bridgeCls) {
    const builtKeepAwake = buildBridgeKeepScreenAwake();
    upsertMethod(bridgeCls.virtualMethods, {
      method: {
        cls: 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;',
        name: 'keepScreenAwake',
        ret: 'V',
        params: [],
      },
      accessFlags: 0x1,
      code: builtKeepAwake.code,
      fixups: builtKeepAwake.extraRefs,
      annotations: ['Landroid/webkit/JavascriptInterface;'],
    });
  }

  // 5. Upsert MainActivity$FileChooserChromeClient (enables PPT/PPTX & Image uploads + hides default WebView video play poster)
  const fcInit = buildFileChooserClientInit();
  const fcShow = buildFileChooserOnShowFileChooser();
  const fcPoster = buildFileChooserGetDefaultVideoPoster();
  const fcClassDef: InternalClassDef = {
    cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
    accessFlags: 0x1,
    superCls: 'Landroid/webkit/WebChromeClient;',
    interfaces: [],
    sourceFile: 'MainActivity.java',
    staticFields: [],
    instanceFields: [{ field: F_FCC_THIS0, accessFlags: 0x10 }],
    directMethods: [
      {
        method: {
          cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
          name: '<init>',
          ret: 'V',
          params: ['Lcom/masjid/tv/MainActivity;'],
        },
        accessFlags: 0x10001,
        code: fcInit.code,
        fixups: fcInit.extraRefs,
        annotations: [],
      },
    ],
    virtualMethods: [
      {
        method: {
          cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
          name: 'getDefaultVideoPoster',
          ret: 'Landroid/graphics/Bitmap;',
          params: [],
        },
        accessFlags: 0x1,
        code: fcPoster.code,
        fixups: fcPoster.extraRefs,
        annotations: [],
      },
      {
        method: {
          cls: 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;',
          name: 'onShowFileChooser',
          ret: 'Z',
          params: [
            'Landroid/webkit/WebView;',
            'Landroid/webkit/ValueCallback;',
            'Landroid/webkit/WebChromeClient$FileChooserParams;',
          ],
        },
        accessFlags: 0x1,
        code: fcShow.code,
        fixups: fcShow.extraRefs,
        annotations: [],
      },
    ],
  };
  const existingFcIdx = classes.findIndex((c) => c.cls === fcClassDef.cls);
  if (existingFcIdx >= 0) classes[existingFcIdx] = fcClassDef;
  else classes.push(fcClassDef);

  // =========================================================================
  // Collect & sort ALL DEX ID pools from final classes + keep original strings/types safely
  // =========================================================================
  const stringSet = new Set<string>(origStrings);
  const typeSet = new Set<string>(origTypes);
  const protoMap = new Map<string, ParsedProtoKey>();
  const fieldMap = new Map<string, ParsedFieldRef>();
  const methodMap = new Map<string, ParsedMethodRef>();

  const protoKey = (ret: string, params: string[]) => `${ret}(${params.join('')})`;
  const fieldKey = (f: ParsedFieldRef) => `${f.cls}->${f.name}:${f.type}`;
  const methodKey = (m: ParsedMethodRef) => `${m.cls}->${m.name}:${m.ret}(${m.params.join('')})`;

  const addType = (t: string) => {
    typeSet.add(t);
    stringSet.add(t);
  };
  const addProto = (ret: string, params: string[]) => {
    addType(ret);
    for (const p of params) addType(p);
    // shorty descriptor
    const shorty = [ret, ...params].map((t) => (t.startsWith('L') || t.startsWith('[') ? 'L' : t)).join('');
    stringSet.add(shorty);
    protoMap.set(protoKey(ret, params), { ret, params });
  };
  const addField = (f: ParsedFieldRef) => {
    addType(f.cls);
    addType(f.type);
    stringSet.add(f.name);
    fieldMap.set(fieldKey(f), f);
  };
  const addMethod = (m: ParsedMethodRef) => {
    addType(m.cls);
    stringSet.add(m.name);
    addProto(m.ret, m.params);
    methodMap.set(methodKey(m), m);
  };

  for (const op of origProtos) addProto(op.ret, op.params);
  for (const ofld of origFields) addField(ofld);
  for (const om of origMethods) addMethod(om);

  for (const c of classes) {
    addType(c.cls);
    if (c.superCls) addType(c.superCls);
    if (c.sourceFile) stringSet.add(c.sourceFile);
    for (const iface of c.interfaces) addType(iface);
    for (const f of [...c.staticFields, ...c.instanceFields]) addField(f.field);
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      addMethod(m.method);
      for (const ann of m.annotations) addType(ann);
      for (const fx of m.fixups) {
        if (fx.type === 'string') stringSet.add(fx.value);
        else if (fx.type === 'type') addType(fx.value);
        else if (fx.type === 'field') addField(fx.value);
        else if (fx.type === 'method') addMethod(fx.value);
      }
      if (m.code) {
        for (const t of m.code.tries) {
          for (const h of t.handler.handlers) addType(h.type);
        }
      }
    }
  }

  // Sort string_ids
  const strings = Array.from(stringSet).sort(compareDexStrings);
  const strToIdx = new Map<string, number>();
  strings.forEach((s, i) => strToIdx.set(s, i));

  // Sort type_ids by descriptor string index
  const types = Array.from(typeSet).sort((a, b) => strToIdx.get(a)! - strToIdx.get(b)!);
  const typeToIdx = new Map<string, number>();
  types.forEach((t, i) => typeToIdx.set(t, i));

  // Sort proto_ids by return_type_idx, then param type_idx lexicographically
  const protos = Array.from(protoMap.values()).sort((a, b) => {
    const rDiff = typeToIdx.get(a.ret)! - typeToIdx.get(b.ret)!;
    if (rDiff !== 0) return rDiff;
    const minLen = Math.min(a.params.length, b.params.length);
    for (let i = 0; i < minLen; i++) {
      const pDiff = typeToIdx.get(a.params[i])! - typeToIdx.get(b.params[i])!;
      if (pDiff !== 0) return pDiff;
    }
    return a.params.length - b.params.length;
  });
  const protoToIdx = new Map<string, number>();
  protos.forEach((p, i) => protoToIdx.set(protoKey(p.ret, p.params), i));

  // Sort field_ids by class_idx, name_idx, type_idx
  const fields = Array.from(fieldMap.values()).sort((a, b) => {
    const cDiff = typeToIdx.get(a.cls)! - typeToIdx.get(b.cls)!;
    if (cDiff !== 0) return cDiff;
    const nDiff = strToIdx.get(a.name)! - strToIdx.get(b.name)!;
    if (nDiff !== 0) return nDiff;
    return typeToIdx.get(a.type)! - typeToIdx.get(b.type)!;
  });
  const fieldToIdx = new Map<string, number>();
  fields.forEach((f, i) => fieldToIdx.set(fieldKey(f), i));

  // Sort method_ids by class_idx, name_idx, proto_idx
  const methods = Array.from(methodMap.values()).sort((a, b) => {
    const cDiff = typeToIdx.get(a.cls)! - typeToIdx.get(b.cls)!;
    if (cDiff !== 0) return cDiff;
    const nDiff = strToIdx.get(a.name)! - strToIdx.get(b.name)!;
    if (nDiff !== 0) return nDiff;
    return protoToIdx.get(protoKey(a.ret, a.params))! - protoToIdx.get(protoKey(b.ret, b.params))!;
  });
  const methodToIdx = new Map<string, number>();
  methods.forEach((m, i) => methodToIdx.set(methodKey(m), i));

  // Build Data Section deterministically
  const headerSize = 0x70; // 112
  const stringIdsSize = strings.length * 4;
  const typeIdsSize = types.length * 4;
  const protoIdsSize = protos.length * 12;
  const fieldIdsSize = fields.length * 8;
  const methodIdsSize = methods.length * 8;
  const classDefsSize = classes.length * 32;

  const stringIdsOff = headerSize;
  const typeIdsOff = stringIdsOff + stringIdsSize;
  const protoIdsOff = typeIdsOff + typeIdsSize;
  const fieldIdsOff = protoIdsOff + protoIdsSize;
  const methodIdsOff = fieldIdsOff + fieldIdsSize;
  const classDefsOff = methodIdsOff + methodIdsSize;
  const dataOff = (classDefsOff + classDefsSize + 3) & ~3;

  const dataChunks: Buffer[] = [];
  let dataCursor = dataOff;
  const alignData = (align: number) => {
    const rem = dataCursor % align;
    if (rem !== 0) {
      const pad = align - rem;
      dataChunks.push(Buffer.alloc(pad));
      dataCursor += pad;
    }
  };
  const appendData = (buf: Buffer): number => {
    const off = dataCursor;
    dataChunks.push(buf);
    dataCursor += buf.length;
    return off;
  };

  // Map list items we will record
  const mapItems: { type: number; size: number; off: number }[] = [
    { type: 0x0000, size: 1, off: 0 },
    { type: 0x0001, size: strings.length, off: stringIdsOff },
    { type: 0x0002, size: types.length, off: typeIdsOff },
    { type: 0x0003, size: protos.length, off: protoIdsOff },
    { type: 0x0004, size: fields.length, off: fieldIdsOff },
    { type: 0x0005, size: methods.length, off: methodIdsOff },
    { type: 0x0006, size: classes.length, off: classDefsOff },
  ];

  // A. code_item (0x2001) - 4-byte aligned
  let codeItemCount = 0;
  let codeItemStartOff = 0;
  const methodCodeOffs = new Map<InternalMethodDef, number>();
  for (const c of classes) {
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      if (!m.code) continue;
      alignData(4);
      if (codeItemCount === 0) codeItemStartOff = dataCursor;
      codeItemCount++;

      // Resolve fixups into final words
      const insns = [...m.code.insns];
      for (const fx of m.fixups) {
        if (fx.type === 'string') {
          insns[fx.wordIdx] = strToIdx.get(fx.value)!;
        } else if (fx.type === 'type') {
          insns[fx.wordIdx] = typeToIdx.get(fx.value)!;
        } else if (fx.type === 'field') {
          insns[fx.wordIdx] = fieldToIdx.get(fieldKey(fx.value))!;
        } else if (fx.type === 'method') {
          insns[fx.wordIdx] = methodToIdx.get(methodKey(fx.value))!;
        }
      }

      const codeHdr = Buffer.alloc(16);
      codeHdr.writeUInt16LE(m.code.registersSize, 0);
      codeHdr.writeUInt16LE(m.code.insSize, 2);
      codeHdr.writeUInt16LE(m.code.outsSize, 4);
      codeHdr.writeUInt16LE(m.code.tries.length, 6);
      codeHdr.writeUInt32LE(0, 8); // debug_info_off
      codeHdr.writeUInt32LE(insns.length, 12);

      const insnBuf = Buffer.alloc(insns.length * 2);
      for (let i = 0; i < insns.length; i++) {
        insnBuf.writeUInt16LE(insns[i] & 0xffff, i * 2);
      }

      const parts: Buffer[] = [codeHdr, insnBuf];
      if (m.code.tries.length > 0) {
        if (insns.length % 2 === 1) parts.push(Buffer.alloc(2));
        const handlerBytes: number[] = [];
        handlerBytes.push(...writeUleb128(m.code.tries.length));
        const tryBuf = Buffer.alloc(m.code.tries.length * 8);
        for (let i = 0; i < m.code.tries.length; i++) {
          const t = m.code.tries[i];
          const handlerRelOff = handlerBytes.length;
          const hCount = t.handler.handlers.length;
          const encSize = t.handler.catchAllAddr !== null ? -hCount : hCount;
          handlerBytes.push(...writeSleb128(encSize));
          for (const ch of t.handler.handlers) {
            handlerBytes.push(...writeUleb128(typeToIdx.get(ch.type)!));
            handlerBytes.push(...writeUleb128(ch.addr));
          }
          if (t.handler.catchAllAddr !== null) {
            handlerBytes.push(...writeUleb128(t.handler.catchAllAddr));
          }
          tryBuf.writeUInt32LE(t.startAddr, i * 8);
          tryBuf.writeUInt16LE(t.insnCount, i * 8 + 4);
          tryBuf.writeUInt16LE(handlerRelOff, i * 8 + 6);
        }
        parts.push(tryBuf, Buffer.from(handlerBytes));
      }

      const itemOff = appendData(Buffer.concat(parts));
      methodCodeOffs.set(m, itemOff);
    }
  }
  if (codeItemCount > 0) {
    mapItems.push({ type: 0x2001, size: codeItemCount, off: codeItemStartOff });
  }

  // B. type_list (0x1001) - 4-byte aligned, deduped by parameter list or interface list
  const typeListCache = new Map<string, number>();
  let typeListCount = 0;
  let typeListStartOff = 0;
  const internTypeList = (list: string[]): number => {
    if (list.length === 0) return 0;
    const key = list.join('|');
    const cached = typeListCache.get(key);
    if (cached !== undefined) return cached;
    alignData(4);
    if (typeListCount === 0) typeListStartOff = dataCursor;
    typeListCount++;
    const buf = Buffer.alloc(4 + list.length * 2);
    buf.writeUInt32LE(list.length, 0);
    for (let i = 0; i < list.length; i++) {
      buf.writeUInt16LE(typeToIdx.get(list[i])!, 4 + i * 2);
    }
    const off = appendData(buf);
    typeListCache.set(key, off);
    return off;
  };

  const protoParamOffs = new Map<string, number>();
  for (const p of protos) {
    protoParamOffs.set(protoKey(p.ret, p.params), internTypeList(p.params));
  }
  const classIfaceOffs = new Map<InternalClassDef, number>();
  for (const c of classes) {
    classIfaceOffs.set(c, internTypeList(c.interfaces));
  }
  if (typeListCount > 0) {
    mapItems.push({ type: 0x1001, size: typeListCount, off: typeListStartOff });
  }

  // C. string_data_item (0x2002) - byte aligned
  const stringDataOffs: number[] = [];
  const stringDataStartOff = dataCursor;
  for (const s of strings) {
    stringDataOffs.push(appendData(encodeMutf8String(s)));
  }
  mapItems.push({ type: 0x2002, size: strings.length, off: stringDataStartOff });

  // D. annotation_item (0x2004) - byte aligned
  const annTypeSet = new Set<string>();
  for (const c of classes) {
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      for (const ann of m.annotations) annTypeSet.add(ann);
    }
  }
  const annItemOffs = new Map<string, number>();
  if (annTypeSet.size > 0) {
    const startOff = dataCursor;
    const annTypes = Array.from(annTypeSet).sort();
    for (const annType of annTypes) {
      const buf = Buffer.concat([
        Buffer.from([0x01]), // VISIBILITY_RUNTIME
        Buffer.from(writeUleb128(typeToIdx.get(annType)!)),
        Buffer.from(writeUleb128(0)), // 0 elements
      ]);
      annItemOffs.set(annType, appendData(buf));
    }
    mapItems.push({ type: 0x2004, size: annTypes.length, off: startOff });
  }

  // E. class_data_item (0x2000) - byte aligned
  const classDataOffs = new Map<InternalClassDef, number>();
  const classDataStartOff = dataCursor;
  let classDataCount = 0;
  for (const c of classes) {
    classDataCount++;
    const sfSorted = [...c.staticFields].sort(
      (a, b) => fieldToIdx.get(fieldKey(a.field))! - fieldToIdx.get(fieldKey(b.field))!
    );
    const ifSorted = [...c.instanceFields].sort(
      (a, b) => fieldToIdx.get(fieldKey(a.field))! - fieldToIdx.get(fieldKey(b.field))!
    );
    const dmSorted = [...c.directMethods].sort(
      (a, b) => methodToIdx.get(methodKey(a.method))! - methodToIdx.get(methodKey(b.method))!
    );
    const vmSorted = [...c.virtualMethods].sort(
      (a, b) => methodToIdx.get(methodKey(a.method))! - methodToIdx.get(methodKey(b.method))!
    );

    const bytes: number[] = [
      ...writeUleb128(sfSorted.length),
      ...writeUleb128(ifSorted.length),
      ...writeUleb128(dmSorted.length),
      ...writeUleb128(vmSorted.length),
    ];

    let prev = 0;
    for (const f of sfSorted) {
      const idx = fieldToIdx.get(fieldKey(f.field))!;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(f.accessFlags));
      prev = idx;
    }
    prev = 0;
    for (const f of ifSorted) {
      const idx = fieldToIdx.get(fieldKey(f.field))!;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(f.accessFlags));
      prev = idx;
    }
    prev = 0;
    for (const m of dmSorted) {
      const idx = methodToIdx.get(methodKey(m.method))!;
      const co = methodCodeOffs.get(m) ?? 0;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(m.accessFlags), ...writeUleb128(co));
      prev = idx;
    }
    prev = 0;
    for (const m of vmSorted) {
      const idx = methodToIdx.get(methodKey(m.method))!;
      const co = methodCodeOffs.get(m) ?? 0;
      bytes.push(...writeUleb128(idx - prev), ...writeUleb128(m.accessFlags), ...writeUleb128(co));
      prev = idx;
    }

    classDataOffs.set(c, appendData(Buffer.from(bytes)));
  }
  mapItems.push({ type: 0x2000, size: classDataCount, off: classDataStartOff });

  // F. annotation_set_item (0x1003) - 4-byte aligned, deduped
  const annSetCache = new Map<string, number>();
  let annSetCount = 0;
  let annSetStartOff = 0;
  const internAnnSet = (anns: string[]): number => {
    const key = anns.join('|');
    const cached = annSetCache.get(key);
    if (cached !== undefined) return cached;
    alignData(4);
    if (annSetCount === 0) annSetStartOff = dataCursor;
    annSetCount++;
    const sorted = [...anns].sort((a, b) => typeToIdx.get(a)! - typeToIdx.get(b)!);
    const buf = Buffer.alloc(4 + sorted.length * 4);
    buf.writeUInt32LE(sorted.length, 0);
    for (let i = 0; i < sorted.length; i++) {
      buf.writeUInt32LE(annItemOffs.get(sorted[i])!, 4 + i * 4);
    }
    const off = appendData(buf);
    annSetCache.set(key, off);
    return off;
  };

  const pendingAnnDirs: { cls: InternalClassDef; entries: { methodIdx: number; setOff: number }[] }[] = [];
  for (const c of classes) {
    const entries: { methodIdx: number; setOff: number }[] = [];
    for (const m of [...c.directMethods, ...c.virtualMethods]) {
      if (m.annotations.length > 0) {
        const setOff = internAnnSet(m.annotations);
        entries.push({ methodIdx: methodToIdx.get(methodKey(m.method))!, setOff });
      }
    }
    if (entries.length > 0) {
      entries.sort((a, b) => a.methodIdx - b.methodIdx);
      pendingAnnDirs.push({ cls: c, entries });
    }
  }
  if (annSetCount > 0) {
    mapItems.push({ type: 0x1003, size: annSetCount, off: annSetStartOff });
  }

  // G. annotations_directory_item (0x2006) - 4-byte aligned
  const classAnnDirOffs = new Map<InternalClassDef, number>();
  if (pendingAnnDirs.length > 0) {
    alignData(4);
    const startOff = dataCursor;
    for (const dir of pendingAnnDirs) {
      const buf = Buffer.alloc(16 + dir.entries.length * 8);
      buf.writeUInt32LE(0, 0); // class_annotations_off
      buf.writeUInt32LE(0, 4); // fields_size
      buf.writeUInt32LE(dir.entries.length, 8); // annotated_methods_size
      buf.writeUInt32LE(0, 12); // annotated_parameters_size
      for (let i = 0; i < dir.entries.length; i++) {
        buf.writeUInt32LE(dir.entries[i].methodIdx, 16 + i * 8);
        buf.writeUInt32LE(dir.entries[i].setOff, 16 + i * 8 + 4);
      }
      classAnnDirOffs.set(dir.cls, appendData(buf));
    }
    mapItems.push({ type: 0x2006, size: pendingAnnDirs.length, off: startOff });
  }

  // H. map_list (0x1000) - 4-byte aligned at end of data section
  alignData(4);
  const mapOff = dataCursor;
  const totalMapCount = mapItems.length + 1;
  const mapBuf = Buffer.alloc(4 + totalMapCount * 12);
  mapBuf.writeUInt32LE(totalMapCount, 0);
  for (let i = 0; i < mapItems.length; i++) {
    mapBuf.writeUInt16LE(mapItems[i].type, 4 + i * 12);
    mapBuf.writeUInt16LE(0, 4 + i * 12 + 2);
    mapBuf.writeUInt32LE(mapItems[i].size, 4 + i * 12 + 4);
    mapBuf.writeUInt32LE(mapItems[i].off, 4 + i * 12 + 8);
  }
  mapBuf.writeUInt16LE(0x1000, 4 + mapItems.length * 12);
  mapBuf.writeUInt16LE(0, 4 + mapItems.length * 12 + 2);
  mapBuf.writeUInt32LE(1, 4 + mapItems.length * 12 + 4);
  mapBuf.writeUInt32LE(mapOff, 4 + mapItems.length * 12 + 8);
  appendData(mapBuf);
  alignData(4);

  const fileSize = dataCursor;
  const dataSize = fileSize - dataOff;
  const out = Buffer.alloc(fileSize);

  // Write header
  Buffer.from('dex\n035\x00', 'ascii').copy(out, 0);
  out.writeUInt32LE(fileSize, 32);
  out.writeUInt32LE(headerSize, 36);
  out.writeUInt32LE(0x12345678, 40); // endian_tag
  out.writeUInt32LE(0, 44); // link_size
  out.writeUInt32LE(0, 48); // link_off
  out.writeUInt32LE(mapOff, 52);
  out.writeUInt32LE(strings.length, 56);
  out.writeUInt32LE(stringIdsOff, 60);
  out.writeUInt32LE(types.length, 64);
  out.writeUInt32LE(typeIdsOff, 68);
  out.writeUInt32LE(protos.length, 72);
  out.writeUInt32LE(protoIdsOff, 76);
  out.writeUInt32LE(fields.length, 80);
  out.writeUInt32LE(fieldIdsOff, 84);
  out.writeUInt32LE(methods.length, 88);
  out.writeUInt32LE(methodIdsOff, 92);
  out.writeUInt32LE(classes.length, 96);
  out.writeUInt32LE(classDefsOff, 100);
  out.writeUInt32LE(dataSize, 104);
  out.writeUInt32LE(dataOff, 108);

  // Write string_ids
  for (let i = 0; i < strings.length; i++) {
    out.writeUInt32LE(stringDataOffs[i], stringIdsOff + i * 4);
  }
  // Write type_ids
  for (let i = 0; i < types.length; i++) {
    out.writeUInt32LE(strToIdx.get(types[i])!, typeIdsOff + i * 4);
  }
  // Write proto_ids
  for (let i = 0; i < protos.length; i++) {
    const p = protos[i];
    const shorty = [p.ret, ...p.params].map((t) => (t.startsWith('L') || t.startsWith('[') ? 'L' : t)).join('');
    out.writeUInt32LE(strToIdx.get(shorty)!, protoIdsOff + i * 12);
    out.writeUInt32LE(typeToIdx.get(p.ret)!, protoIdsOff + i * 12 + 4);
    out.writeUInt32LE(protoParamOffs.get(protoKey(p.ret, p.params)) ?? 0, protoIdsOff + i * 12 + 8);
  }
  // Write field_ids
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    out.writeUInt16LE(typeToIdx.get(f.cls)!, fieldIdsOff + i * 8);
    out.writeUInt16LE(typeToIdx.get(f.type)!, fieldIdsOff + i * 8 + 2);
    out.writeUInt32LE(strToIdx.get(f.name)!, fieldIdsOff + i * 8 + 4);
  }
  // Write method_ids
  for (let i = 0; i < methods.length; i++) {
    const m = methods[i];
    out.writeUInt16LE(typeToIdx.get(m.cls)!, methodIdsOff + i * 8);
    out.writeUInt16LE(protoToIdx.get(protoKey(m.ret, m.params))!, methodIdsOff + i * 8 + 2);
    out.writeUInt32LE(strToIdx.get(m.name)!, methodIdsOff + i * 8 + 4);
  }
  // Write class_defs
  for (let i = 0; i < classes.length; i++) {
    const c = classes[i];
    const base = classDefsOff + i * 32;
    out.writeUInt32LE(typeToIdx.get(c.cls)!, base);
    out.writeUInt32LE(c.accessFlags, base + 4);
    out.writeUInt32LE(c.superCls ? typeToIdx.get(c.superCls)! : 0xffffffff, base + 8);
    out.writeUInt32LE(classIfaceOffs.get(c) ?? 0, base + 12);
    out.writeUInt32LE(c.sourceFile ? strToIdx.get(c.sourceFile)! : 0xffffffff, base + 16);
    out.writeUInt32LE(classAnnDirOffs.get(c) ?? 0, base + 20);
    out.writeUInt32LE(classDataOffs.get(c) ?? 0, base + 24);
    out.writeUInt32LE(0, base + 28); // static_values_off
  }

  // Copy data section
  Buffer.concat(dataChunks).copy(out, dataOff);

  // Finalize SHA-1 signature and Adler32 checksum
  const sha1 = crypto.createHash('sha1').update(out.subarray(32)).digest();
  sha1.copy(out, 12);
  const checksum = adler32(out.subarray(12));
  out.writeUInt32LE(checksum, 8);

  // Self-verify every table & Dalvik instruction before returning
  parseAndVerifyDex(out);
  return out;
}

/**
 * Verifies that a TV APK's classes.dex includes the complete screen-awake,
 * WakeLock, lifecycle cleanup, configuration-change, WebView crash-recovery,
 * and BootReceiver bytecode implementation. Throws on any missing piece.
 */
export function verifyPatchedTvDexKeepAwake(dexBuf: Buffer): DecodedDexSummary {
  const summary = parseAndVerifyDex(dexBuf);
  if (!summary.headerChecksumValid || !summary.headerSha1Valid) {
    throw new Error('TV DEX failed checksum or SHA-1 verification');
  }
  const maClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
  if (!maClass) throw new Error('MainActivity missing from TV DEX');
  if (!maClass.interfaces.includes('Ljava/lang/Runnable;')) {
    throw new Error('MainActivity must implement java.lang.Runnable');
  }

  for (const fieldName of ['wakeLock', 'pulseWakeLock', 'cpuWakeLock', 'keepAwakeHandler', 'mediaSession']) {
    if (!maClass.instanceFields.some((f) => f.field.name === fieldName)) {
      throw new Error(`MainActivity missing required WakeLock/MediaSession field: ${fieldName}`);
    }
  }

  const allMethods = [...maClass.directMethods, ...maClass.virtualMethods];
  const findMethod = (name: string) => allMethods.find((m) => m.method.name === name);
  const calledNames = (m: ParsedEncodedMethod | undefined): Set<string> => {
    const names = new Set<string>();
    if (!m?.code) return names;
    let pc = 0;
    while (pc < m.code.insns.length) {
      const unit = m.code.insns[pc];
      const op = unit & 0xff;
      const len = getInsnLength(m.code.insns, pc);
      if (op >= 0x6e && op <= 0x72 && pc + 1 < m.code.insns.length) {
        names.add(summary.methods[m.code.insns[pc + 1]].name);
      }
      pc += len;
    }
    return names;
  };

  for (const reqMethod of [
    'ensureKeepScreenAwake',
    'releaseWakeLock',
    'hideSystemUI',
    'onCreate',
    'onStart',
    'onResume',
    'onPause',
    'onStop',
    'onDestroy',
    'onWindowFocusChanged',
    'onConfigurationChanged',
    'onUserInteraction',
    'onBackPressed',
    'recoverRenderProcess',
    'run',
  ]) {
    const m = findMethod(reqMethod);
    if (!m?.code) throw new Error(`MainActivity missing method code: ${reqMethod}`);
  }

  const onCreate = findMethod('onCreate')!;
  let hasFullWindowFlags = false;
  let onCreatePc = 0;
  while (onCreatePc < onCreate.code!.insns.length) {
    const op = onCreate.code!.insns[onCreatePc] & 0xff;
    const len = getInsnLength(onCreate.code!.insns, onCreatePc);
    if (op === 0x14 && len === 3) {
      const val32 = (onCreate.code!.insns[onCreatePc + 1] | (onCreate.code!.insns[onCreatePc + 2] << 16)) >>> 0;
      if (val32 === 0x01680480) hasFullWindowFlags = true;
    }
    onCreatePc += len;
  }
  if (!hasFullWindowFlags) {
    throw new Error('MainActivity.onCreate missing 0x01680480 (FLAG_KEEP_SCREEN_ON | FULLSCREEN | TURN_SCREEN_ON) flags');
  }
  if (!calledNames(onCreate).has('run')) {
    throw new Error('MainActivity.onCreate must invoke run()');
  }

  const onStopCalls = calledNames(findMethod('onStop'));
  if (!onStopCalls.has('isFinishing') || !onStopCalls.has('releaseWakeLock') || !onStopCalls.has('run')) {
    throw new Error('MainActivity.onStop must check isFinishing(), releasing WakeLocks only when finishing and calling run() otherwise');
  }

  const onConfigCalls = calledNames(findMethod('onConfigurationChanged'));
  if (!onConfigCalls.has('ensureKeepScreenAwake') || !onConfigCalls.has('hideSystemUI')) {
    throw new Error('MainActivity.onConfigurationChanged must call ensureKeepScreenAwake() and hideSystemUI()');
  }

  const ensureMethod = findMethod('ensureKeepScreenAwake')!;
  if (ensureMethod.code!.tries.length < 6) {
    throw new Error('MainActivity.ensureKeepScreenAwake must guard all 6 blocks (Window, API27, FullWakeLock, UserActivityPulse, CpuWakeLock, MediaSession) with try/catch');
  }
  let hasFullWakeLockConst = false;
  let ensurePc = 0;
  while (ensurePc < ensureMethod.code!.insns.length) {
    const op = ensureMethod.code!.insns[ensurePc] & 0xff;
    const len = getInsnLength(ensureMethod.code!.insns, ensurePc);
    if (op === 0x14 && len === 3) {
      const val32 = (ensureMethod.code!.insns[ensurePc + 1] | (ensureMethod.code!.insns[ensurePc + 2] << 16)) >>> 0;
      if (val32 === 0x3000001a) hasFullWakeLockConst = true;
    }
    ensurePc += len;
  }
  if (!hasFullWakeLockConst) {
    throw new Error('MainActivity.ensureKeepScreenAwake missing 0x3000001a (FULL_WAKE_LOCK | ACQUIRE_CAUSES_WAKEUP | ON_AFTER_RELEASE)');
  }
  if (!summary.strings.includes('MasjidTV:UserActivityPulse')) {
    throw new Error('TV DEX missing MasjidTV:UserActivityPulse WakeLock tag');
  }
  if (!summary.strings.includes('MasjidTVDisplay')) {
    throw new Error('TV DEX missing MasjidTVDisplay MediaSession tag');
  }

  const ensureCalls = calledNames(ensureMethod);
  for (const call of [
    'addFlags',
    'setKeepScreenOn',
    'onResume',
    'resumeTimers',
    'newWakeLock',
    'setReferenceCounted',
    'acquire',
    'release',
    'setFlags',
    'elapsedRealtime',
    'setState',
    'build',
    'setPlaybackState',
    'setActive',
  ]) {
    if (!ensureCalls.has(call)) {
      throw new Error(`MainActivity.ensureKeepScreenAwake missing ${call}`);
    }
  }

  const runCalls = calledNames(findMethod('run'));
  for (const call of ['ensureKeepScreenAwake', 'removeCallbacks', 'postDelayed']) {
    if (!runCalls.has(call)) throw new Error(`MainActivity.run missing ${call}`);
  }

  const wvcClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$1;');
  if (!wvcClass?.virtualMethods.some((m) => m.method.name === 'onRenderProcessGone')) {
    throw new Error('MainActivity$1 missing onRenderProcessGone');
  }

  const bridgeClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;');
  const bridgeKeep = bridgeClass?.virtualMethods.find((m) => m.method.name === 'keepScreenAwake');
  if (!bridgeKeep || !bridgeKeep.annotations?.includes('Landroid/webkit/JavascriptInterface;')) {
    throw new Error('AndroidStorageBridge missing @JavascriptInterface keepScreenAwake()');
  }

  const bootClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/BootReceiver;');
  if (!bootClass?.virtualMethods.some((m) => m.method.name === 'onReceive')) {
    throw new Error('BootReceiver missing onReceive');
  }

  if (!summary.strings.includes('.mp4') || !summary.strings.includes('video/mp4')) {
    throw new Error('TV DEX getMimeType/interceptLocalAsset missing .mp4 / video/mp4 support for splash video');
  }
  const fcClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$FileChooserChromeClient;');
  if (!fcClass?.virtualMethods.some((m) => m.method.name === 'onShowFileChooser')) {
    throw new Error('TV DEX missing MainActivity$FileChooserChromeClient.onShowFileChooser');
  }
  if (!fcClass?.virtualMethods.some((m) => m.method.name === 'getDefaultVideoPoster')) {
    throw new Error('TV DEX missing MainActivity$FileChooserChromeClient.getDefaultVideoPoster');
  }
  if (!findMethod('onActivityResult')) {
    throw new Error('TV DEX MainActivity missing onActivityResult for WebView file upload');
  }

  return summary;
}

export function generateSyncedMainActivityJava(): string {
  return `package com.masjid.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;

public class MainActivity extends Activity implements Runnable {
    private WebView webView;
    private PowerManager.WakeLock wakeLock;
    private PowerManager.WakeLock pulseWakeLock;
    private PowerManager.WakeLock cpuWakeLock;
    private Handler keepAwakeHandler;
    private MediaSession mediaSession;
    private static final String PREFS_NAME = "MasjidTVPrefs";
    private static final int TV_WINDOW_FLAGS =
        WindowManager.LayoutParams.FLAG_FULLSCREEN
        | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
        | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED;

    public class AndroidStorageBridge {
        private final Context context;

        public AndroidStorageBridge(Context ctx) {
            this.context = ctx;
        }

        @JavascriptInterface
        public String getItem(String key) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            return prefs.getString(key, null);
        }

        @JavascriptInterface
        public void setItem(String key, String value) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(key, value).apply();
        }

        @JavascriptInterface
        public void keepScreenAwake() {
            runOnUiThread(MainActivity.this);
        }
    }

    private void ensureKeepScreenAwake() {
        try {
            Window window = getWindow();
            if (window != null) {
                window.addFlags(TV_WINDOW_FLAGS);
                View decorView = window.getDecorView();
                if (decorView != null) {
                    decorView.setKeepScreenOn(true);
                }
            }
            if (webView != null) {
                webView.setKeepScreenOn(true);
                webView.onResume();
                webView.resumeTimers();
            }
        } catch (Throwable ignored) {
        }

        try {
            if (Build.VERSION.SDK_INT >= 27) {
                setShowWhenLocked(true);
                setTurnScreenOn(true);
            }
        } catch (Throwable ignored) {
        }

        try {
            if (wakeLock == null) {
                Object pmObj = getSystemService(Context.POWER_SERVICE);
                if (pmObj instanceof PowerManager) {
                    PowerManager pm = (PowerManager) pmObj;
                    // FULL_WAKE_LOCK | ACQUIRE_CAUSES_WAKEUP | ON_AFTER_RELEASE (0x3000001a)
                    wakeLock = pm.newWakeLock(
                        PowerManager.FULL_WAKE_LOCK
                            | PowerManager.ACQUIRE_CAUSES_WAKEUP
                            | PowerManager.ON_AFTER_RELEASE,
                        "MasjidTV:KeepAwake"
                    );
                    wakeLock.setReferenceCounted(false);
                }
            }
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire();
            }
        } catch (Throwable ignored) {
        }

        try {
            // Reuses a single cached pulseWakeLock (zero per-tick WakeLock/Binder allocations)
            if (pulseWakeLock == null) {
                Object pmObj = getSystemService(Context.POWER_SERVICE);
                if (pmObj instanceof PowerManager) {
                    PowerManager pm = (PowerManager) pmObj;
                    pulseWakeLock = pm.newWakeLock(
                        PowerManager.FULL_WAKE_LOCK
                            | PowerManager.ACQUIRE_CAUSES_WAKEUP
                            | PowerManager.ON_AFTER_RELEASE,
                        "MasjidTV:UserActivityPulse"
                    );
                    if (pulseWakeLock != null) {
                        pulseWakeLock.setReferenceCounted(false);
                    }
                }
            }
            if (pulseWakeLock != null) {
                pulseWakeLock.acquire(1000L);
                pulseWakeLock.release();
            }
        } catch (Throwable ignored) {
        }

        try {
            if (cpuWakeLock == null) {
                Object pmObj = getSystemService(Context.POWER_SERVICE);
                if (pmObj instanceof PowerManager) {
                    PowerManager pm = (PowerManager) pmObj;
                    cpuWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MasjidTV:CpuAwake");
                    cpuWakeLock.setReferenceCounted(false);
                }
            }
            if (cpuWakeLock != null && !cpuWakeLock.isHeld()) {
                cpuWakeLock.acquire();
            }
        } catch (Throwable ignored) {
        }

        try {
            if (mediaSession == null) {
                mediaSession = new MediaSession(this, "MasjidTVDisplay");
                mediaSession.setFlags(
                    MediaSession.FLAG_HANDLES_MEDIA_BUTTONS
                        | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
                );
            }
            if (mediaSession != null) {
                PlaybackState state = new PlaybackState.Builder()
                    .setState(PlaybackState.STATE_PLAYING, SystemClock.elapsedRealtime(), 1.0f)
                    .build();
                mediaSession.setPlaybackState(state);
                mediaSession.setActive(true);
            }
        } catch (Throwable ignored) {
        }
    }

    private void releaseWakeLock() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Throwable ignored) {
        }
        try {
            if (pulseWakeLock != null && pulseWakeLock.isHeld()) {
                pulseWakeLock.release();
            }
        } catch (Throwable ignored) {
        }
        try {
            if (cpuWakeLock != null && cpuWakeLock.isHeld()) {
                cpuWakeLock.release();
            }
        } catch (Throwable ignored) {
        }
        try {
            if (keepAwakeHandler != null) {
                keepAwakeHandler.removeCallbacks(this);
            }
        } catch (Throwable ignored) {
        }
        try {
            if (mediaSession != null) {
                mediaSession.setActive(false);
                mediaSession.release();
                mediaSession = null;
            }
        } catch (Throwable ignored) {
        }
    }

    private String getMimeType(String path) {
        if (path == null) return "application/octet-stream";
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".mp4")) return "video/mp4";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    private WebResourceResponse interceptLocalAsset(String url) {
        if (url == null) return null;
        try {
            if (url.toLowerCase().endsWith(".mp4")) return null;
            Uri uri = Uri.parse(url);
            String scheme = uri.getScheme();
            String path = uri.getPath();
            if (path == null) return null;
            String assetPath = null;
            if ("file".equals(scheme)) {
                if (path.startsWith("/android_asset/")) {
                    assetPath = path.substring("/android_asset/".length());
                } else if (path.startsWith("/assets/")) {
                    assetPath = "www" + path;
                } else if (path.startsWith("/fonts/")) {
                    assetPath = "www" + path;
                }
            }
            if (assetPath != null) {
                InputStream is = getAssets().open(assetPath);
                return new WebResourceResponse(getMimeType(assetPath), "UTF-8", is);
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(TV_WINDOW_FLAGS, TV_WINDOW_FLAGS);
        hideSystemUI();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#030A07"));
        webView.setLayerType(View.LAYER_TYPE_NONE, null);
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        setContentView(webView);
        webView.requestFocus();

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setRenderPriority(WebSettings.RenderPriority.HIGH);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setTextZoom(100);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        webView.addJavascriptInterface(new AndroidStorageBridge(this), "AndroidStorage");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public Bitmap getDefaultVideoPoster() {
                return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888);
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null) {
                    WebResourceResponse res = interceptLocalAsset(request.getUrl().toString());
                    if (res != null) return res;
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                WebResourceResponse res = interceptLocalAsset(url);
                if (res != null) return res;
                return super.shouldInterceptRequest(view, url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript("window.__MASJID_TV_APK__ = true;", null);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                try {
                    recoverRenderProcess(view);
                } catch (Throwable ignored) {
                }
                return true;
            }
        });

        webView.loadUrl("file:///android_asset/www/index.html?tv=1");
        run();
    }

    public void recoverRenderProcess(WebView deadView) {
        try {
            if (deadView != null) {
                ViewParent parent = deadView.getParent();
                if (parent instanceof ViewGroup) {
                    ((ViewGroup) parent).removeView(deadView);
                }
                deadView.destroy();
            }
            webView = null;
            releaseWakeLock();
            if (!isFinishing()) {
                recreate();
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        run();
    }

    @Override
    protected void onResume() {
        super.onResume();
        run();
        try {
            if (webView != null) {
                webView.onResume();
                webView.resumeTimers();
                webView.requestFocus();
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        run();
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (isFinishing()) {
            releaseWakeLock();
        } else {
            run();
        }
    }

    @Override
    protected void onDestroy() {
        releaseWakeLock();
        try {
            if (webView != null) {
                ViewParent parent = webView.getParent();
                if (parent instanceof ViewGroup) {
                    ((ViewGroup) parent).removeView(webView);
                }
                webView.stopLoading();
                webView.destroy();
                webView = null;
            }
        } catch (Throwable ignored) {
        }
        super.onDestroy();
    }

    @Override
    public void onUserInteraction() {
        super.onUserInteraction();
        ensureKeepScreenAwake();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        ensureKeepScreenAwake();
        hideSystemUI();
    }

    @Override
    public void run() {
        if (isFinishing() || (Build.VERSION.SDK_INT >= 17 && isDestroyed())) {
            releaseWakeLock();
            return;
        }
        ensureKeepScreenAwake();
        hideSystemUI();
        try {
            if (keepAwakeHandler == null) {
                keepAwakeHandler = new Handler(Looper.getMainLooper());
            }
            keepAwakeHandler.removeCallbacks(this);
            keepAwakeHandler.postDelayed(this, 10000L);
        } catch (Throwable ignored) {
        }
    }

    private void hideSystemUI() {
        try {
            Window window = getWindow();
            if (window == null) return;
            View decorView = window.getDecorView();
            if (decorView != null) {
                decorView.setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                );
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        run();
    }

    private String mapKeyCodeToAction(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_DPAD_UP:
                return "UP";
            case KeyEvent.KEYCODE_DPAD_DOWN:
                return "DOWN";
            case KeyEvent.KEYCODE_DPAD_LEFT:
                return "LEFT";
            case KeyEvent.KEYCODE_DPAD_RIGHT:
                return "RIGHT";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A:
                return "OK";
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_SETTINGS:
            case KeyEvent.KEYCODE_INFO:
            case KeyEvent.KEYCODE_GUIDE:
                return "MENU";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
                return "BACK";
            default:
                return null;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (webView != null && event != null) {
            int keyCode = event.getKeyCode();
            String remoteAction = mapKeyCodeToAction(keyCode);
            if (remoteAction != null) {
                if (event.getAction() == KeyEvent.ACTION_DOWN) {
                    final String action = remoteAction;
                    webView.evaluateJavascript(
                        "(function() {" +
                        "  var a = document.activeElement;" +
                        "  var isTyping = a && ((a.tagName === 'INPUT' && a.type !== 'checkbox' && a.type !== 'range') || a.tagName === 'TEXTAREA');" +
                        "  if (isTyping && ('" + action + "' === 'OK' || '" + action + "' === 'BACK')) { a.blur(); return 'BLURRED'; }" +
                        "  if (isTyping) { return 'TYPING'; }" +
                        "  if (window.__handleAndroidTvKey) { window.__handleAndroidTvKey('" + action + "'); return 'HANDLED'; }" +
                        "  return 'NONE';" +
                        "})()",
                        null
                    );
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        }
    }
}
`;
}

export function generateSyncedBootReceiverJava(): string {
  return `package com.masjid.tv;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            if (context == null) return;
            Intent i = new Intent(context, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            context.startActivity(i);
        } catch (Throwable ignored) {
        }
    }
}
`;
}

export function generateSyncedAndroidManifestXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.masjid.tv.display"
    android:versionCode="28"
    android:versionName="2.4"
    android:installLocation="auto">

    <uses-sdk
        android:minSdkVersion="21"
        android:targetSdkVersion="28" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />

    <uses-feature
        android:name="android.software.leanback"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.touchscreen"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:banner="@drawable/banner"
        android:label="@string/app_name"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="true"
        android:theme="@android:style/Theme.Black.NoTitleBar.Fullscreen">

        <activity
            android:name="com.masjid.tv.MainActivity"
            android:label="@string/app_name"
            android:banner="@drawable/banner"
            android:icon="@mipmap/ic_launcher"
            android:screenOrientation="sensorLandscape"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:launchMode="singleTask"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
            </intent-filter>
        </activity>

        <receiver
            android:name="com.masjid.tv.BootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.QUICKBOOT_POWERON" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </receiver>
    </application>
</manifest>
`;
}

function zipCrc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Synchronizes Android Studio source ZIP with the exact screen-awake MainActivity.java,
 * BootReceiver.java, AndroidManifest.xml, and current compiled web assets (index-*.js/css, html, sw.js).
 */
export function syncAndroidStudioSourceZipBuffer(
  existingZipBuf: Buffer,
  assets: {
    htmlData: Buffer;
    mobileSettingsData: Buffer;
    swData: Buffer;
    manifestData: Buffer;
    jsFile: string;
    jsData: Buffer;
    cssFile: string;
    cssData: Buffer;
    tvBgAssets?: { name: string; data: Buffer }[];
  }
): Buffer {
  const eocdPos = existingZipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocdPos < 0) throw new Error('Invalid Android Studio source ZIP (missing EOCD)');
  const total = existingZipBuf.readUInt16LE(eocdPos + 10);
  let pos = existingZipBuf.readUInt32LE(eocdPos + 16);
  const keptEntries: { name: string; data: Buffer }[] = [];

  const replaceSet = new Set([
    'app/src/main/java/com/masjid/tv/MainActivity.java',
    'app/src/main/java/com/masjid/tv/BootReceiver.java',
    'app/src/main/AndroidManifest.xml',
    'app/src/main/assets/www/index.html',
    'app/src/main/assets/www/mobile-settings.html',
    'app/src/main/assets/www/sw.js',
    'app/src/main/assets/www/manifest.json',
  ]);

  for (let i = 0; i < total; i++) {
    const comp = existingZipBuf.readUInt16LE(pos + 10);
    const compSize = existingZipBuf.readUInt32LE(pos + 20);
    const nameLen = existingZipBuf.readUInt16LE(pos + 28);
    const extraLen = existingZipBuf.readUInt16LE(pos + 30);
    const commentLen = existingZipBuf.readUInt16LE(pos + 32);
    const lfhOff = existingZipBuf.readUInt32LE(pos + 42);
    const name = existingZipBuf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;

    const isOldBundleAsset =
      name.startsWith('app/src/main/assets/www/assets/index-') &&
      (name.endsWith('.js') || name.endsWith('.css'));
    const isOldAiStudioBg =
      name.startsWith('app/src/main/assets/www/assets/aistudio/') ||
      (name.startsWith('app/src/main/assets/www/assets/bg-') && name.endsWith('.jpg')) ||
      name === 'app/src/main/assets/www/assets/splash-intro.mp4' ||
      name === 'app/src/main/assets/www/assets/theme5-botanical-smooth.mp4' ||
      name === 'app/src/main/assets/www/assets/theme5-botanical-countdown.mp4' ||
      name === 'app/src/main/assets/www/assets/theme5-misty-canopy.jpg' ||
      name === 'app/src/main/assets/www/assets/logo.png' ||
      name === 'app/src/main/assets/www/assets/logo-hd.png' ||
      name === 'app/src/main/assets/www/assets/jama-masjid-app-qr.png' ||
      name === 'app/src/main/assets/www/assets/mobile-home-preview.png';
    if (replaceSet.has(name) || isOldBundleAsset || isOldAiStudioBg) continue;

    const ln = existingZipBuf.readUInt16LE(lfhOff + 26);
    const le = existingZipBuf.readUInt16LE(lfhOff + 28);
    const raw = existingZipBuf.subarray(lfhOff + 30 + ln + le, lfhOff + 30 + ln + le + compSize);
    const data = comp === 8 ? zlib.inflateRawSync(raw) : Buffer.from(raw);
    keptEntries.push({ name, data });
  }

  const finalEntries: { name: string; data: Buffer }[] = [
    ...keptEntries,
    { name: 'app/src/main/AndroidManifest.xml', data: Buffer.from(generateSyncedAndroidManifestXml(), 'utf8') },
    { name: 'app/src/main/java/com/masjid/tv/MainActivity.java', data: Buffer.from(generateSyncedMainActivityJava(), 'utf8') },
    { name: 'app/src/main/java/com/masjid/tv/BootReceiver.java', data: Buffer.from(generateSyncedBootReceiverJava(), 'utf8') },
    { name: 'app/src/main/assets/www/index.html', data: assets.htmlData },
    { name: 'app/src/main/assets/www/mobile-settings.html', data: assets.mobileSettingsData },
    { name: 'app/src/main/assets/www/sw.js', data: assets.swData },
    { name: 'app/src/main/assets/www/manifest.json', data: assets.manifestData },
    { name: `app/src/main/assets/www/assets/${assets.jsFile}`, data: assets.jsData },
    { name: `app/src/main/assets/www/assets/${assets.cssFile}`, data: assets.cssData },
    ...(assets.tvBgAssets || []).map((bg) => ({
      name: `app/src/main/assets/www/assets/${bg.name}`,
      data: bg.data,
    })),
  ];

  const lfhParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const e of finalEntries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    const uncompSize = e.data.length;
    const crc = zipCrc32(e.data);
    const compData = zlib.deflateRawSync(e.data, { level: 9 });
    const compSize = compData.length;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0, 6);
    lfh.writeUInt16LE(8, 8);
    lfh.writeUInt16LE(0, 10);
    lfh.writeUInt16LE(0x5421, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(compSize, 18);
    lfh.writeUInt32LE(uncompSize, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);

    const lfhOff = offset;
    const rec = Buffer.concat([lfh, nameBuf, compData]);
    lfhParts.push(rec);
    offset += rec.length;

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0x5421, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(compSize, 20);
    cd.writeUInt32LE(uncompSize, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(lfhOff, 42);
    cdParts.push(Buffer.concat([cd, nameBuf]));
  }

  const centralDir = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(finalEntries.length, 8);
  eocd.writeUInt16LE(finalEntries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...lfhParts, centralDir, eocd]);
}

