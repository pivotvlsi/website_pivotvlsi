/*
 * Intel 8085 Assembly Tetris Lab (CPU Core, Two-Pass Assembler, and 16x16 VRAM Tetris ROM)
 * All variables, classes, functions, parameters, and element IDs use Sanskrit terms in Devanagari script.
 */

const पञ्जिका_सङ्केतः = { B: 0, C: 1, D: 2, E: 3, H: 4, L: 5, M: 6, A: 7 };
const युगल_पञ्जिका = { B: 0, BC: 0, D: 1, DE: 1, H: 2, HL: 2, SP: 3 };

// Built-in 8085 Assembly Tetris ROM with all 7 Tetrominoes (I, O, T, S, Z, J, L) x 4 Rotations
// Hardware Map:
//   0xF000-0xF0FF : 16x16 Display VRAM (Cols 0..1 & 14..15 = Wall 08H, Cols 2..13 = Playfield)
//   PORT 00H (IN) : Key Latch (0=None, 1=Left, 2=Right, 3=Rotate, 4=Drop)
//   PORT 01H (IN) : Hardware LFSR Random Byte
//   PORT 02H (OUT): Score Display
//   PORT 03H (OUT): Status (00=OK, 01=Lock, 02=Line Clear, 03=Game Over)
//   PORT 04H (OUT): VSYNC Frame Strobe
const पूर्वनिर्धारित_संहिता = `; ============================================================================
; Intel 8085 Tetris ROM - All 7 Tetrominoes (I, O, T, S, Z, J, L) x 4 Rotations
; RAM:
;   2000H=CUR_X, 2001H=CUR_Y, 2002H=CUR_TYPE(0..6), 2003H=CUR_ROT(0..3)
;   2004H=SCORE, 2005H=TICK, 2010H=TEST_X, 2011H=TEST_Y, 2012H=TEST_ROT
;   2013H=CELL_VAL, 2014H=SHAPE_PTR_L, 2015H=SHAPE_PTR_H
; ============================================================================
        ORG 0800H

START:
        LXI SP, 0FFFFH
        LXI H, 0F000H
        MVI C, 00H
CLR_VRAM:
        MVI M, 00H
        INX H
        DCR C
        JNZ CLR_VRAM

        ; Draw left/right walls (cols 0, 1, 14, 15)
        MVI B, 00H
DRAW_WALLS:
        MOV A, B
        RLC
        RLC
        RLC
        RLC
        ANI 0F0H
        MOV L, A
        MVI H, 0F0H
        MVI M, 08H
        INR L
        MVI M, 08H
        MOV A, L
        ADI 0DH
        MOV L, A
        MVI M, 08H
        INR L
        MVI M, 08H
        INR B
        MOV A, B
        CPI 10H
        JNZ DRAW_WALLS

        MVI A, 00H
        STA 2004H
        OUT 02H
        OUT 03H
        CALL SPAWN_PIECE

GAME_LOOP:
        MVI A, 09H
        STA 2013H
        CALL DRAW_PIECE
        OUT 04H
        MVI A, 00H
        STA 2013H
        CALL DRAW_PIECE

        ; Read input key
        IN 00H
        CPI 01H
        JZ TRY_LEFT
        CPI 02H
        JZ TRY_RIGHT
        CPI 03H
        JZ TRY_ROTATE
        CPI 04H
        JZ DO_FALL
        JMP GRAVITY

TRY_LEFT:
        LDA 2000H
        DCR A
        STA 2010H
        LDA 2001H
        STA 2011H
        LDA 2003H
        STA 2012H
        CALL CHECK_FIT
        CPI 00H
        JNZ GRAVITY
        LDA 2010H
        STA 2000H
        JMP GRAVITY

TRY_RIGHT:
        LDA 2000H
        INR A
        STA 2010H
        LDA 2001H
        STA 2011H
        LDA 2003H
        STA 2012H
        CALL CHECK_FIT
        CPI 00H
        JNZ GRAVITY
        LDA 2010H
        STA 2000H
        JMP GRAVITY

TRY_ROTATE:
        LDA 2000H
        STA 2010H
        LDA 2001H
        STA 2011H
        LDA 2003H
        INR A
        ANI 03H
        STA 2012H
        CALL CHECK_FIT
        CPI 00H
        JNZ GRAVITY
        LDA 2012H
        STA 2003H
        JMP GRAVITY

GRAVITY:
        LDA 2005H
        INR A
        STA 2005H
        ANI 01H
        JNZ GAME_LOOP

DO_FALL:
        LDA 2000H
        STA 2010H
        LDA 2001H
        INR A
        STA 2011H
        LDA 2003H
        STA 2012H
        CALL CHECK_FIT
        CPI 00H
        JNZ LOCK_AND_NEXT
        LDA 2011H
        STA 2001H
        JMP GAME_LOOP

LOCK_AND_NEXT:
        LDA 2002H
        INR A
        STA 2013H
        CALL DRAW_PIECE
        MVI A, 01H
        OUT 03H
        LDA 2004H
        INR A
        STA 2004H
        OUT 02H
        CALL SPAWN_PIECE
        LDA 2000H
        STA 2010H
        LDA 2001H
        STA 2011H
        LDA 2003H
        STA 2012H
        CALL CHECK_FIT
        CPI 00H
        JZ GAME_LOOP
        MVI A, 03H
        OUT 03H
        HLT

SPAWN_PIECE:
        MVI A, 06H
        STA 2000H
        MVI A, 00H
        STA 2001H
        STA 2003H
RAND_LOOP:
        IN 01H
        ANI 07H
        CPI 07H
        JZ RAND_LOOP
        STA 2002H
        RET

; Computes HL = SHAPES + (CUR_TYPE * 16) + (2012H * 4)
GET_SHAPE_PTR:
        LDA 2002H
        RLC
        RLC
        RLC
        RLC
        ANI 0F0H
        MOV B, A
        LDA 2012H
        RLC
        RLC
        ANI 0CH
        ADD B
        MOV E, A
        MVI D, 00H
        LXI H, SHAPES
        DAD D
        RET

; Checks if piece at (2010H, 2011H, rot=2012H) fits. Returns A=0 if OK, A=1 if blocked.
CHECK_FIT:
        CALL GET_SHAPE_PTR
        MVI C, 04H
FIT_LOOP:
        MOV A, M
        MOV B, A
        ANI 0FH
        MOV D, A
        LDA 2010H
        ADD D
        MOV D, A
        MOV A, B
        RRC
        RRC
        RRC
        RRC
        ANI 0FH
        MOV E, A
        LDA 2011H
        ADD E
        CPI 10H
        JNC FIT_FAIL
        RLC
        RLC
        RLC
        RLC
        ANI 0F0H
        ORA D
        MOV E, A
        MVI D, 0F0H
        LDAX D
        CPI 00H
        JNZ FIT_FAIL
        INX H
        DCR C
        JNZ FIT_LOOP
        MVI A, 00H
        RET
FIT_FAIL:
        MVI A, 01H
        RET

; Draws/Clears/Locks active piece using 2013H as VRAM value
DRAW_PIECE:
        LDA 2003H
        STA 2012H
        CALL GET_SHAPE_PTR
        MVI C, 04H
DRAW_LOOP:
        MOV A, M
        MOV B, A
        ANI 0FH
        MOV D, A
        LDA 2000H
        ADD D
        MOV D, A
        MOV A, B
        RRC
        RRC
        RRC
        RRC
        ANI 0FH
        MOV E, A
        LDA 2001H
        ADD E
        RLC
        RLC
        RLC
        RLC
        ANI 0F0H
        ORA D
        MOV E, A
        MVI D, 0F0H
        LDA 2013H
        STAX D
        INX H
        DCR C
        JNZ DRAW_LOOP
        RET

; 7 Tetrominoes x 4 Rotations x 4 Cells (each byte = (dy << 4) | dx)
SHAPES:
        ; 0: I-Piece
        DB 10H, 11H, 12H, 13H
        DB 02H, 12H, 22H, 32H
        DB 20H, 21H, 22H, 23H
        DB 01H, 11H, 21H, 31H
        ; 1: O-Piece
        DB 01H, 02H, 11H, 12H
        DB 01H, 02H, 11H, 12H
        DB 01H, 02H, 11H, 12H
        DB 01H, 02H, 11H, 12H
        ; 2: T-Piece
        DB 01H, 10H, 11H, 12H
        DB 01H, 11H, 12H, 21H
        DB 10H, 11H, 12H, 21H
        DB 01H, 10H, 11H, 21H
        ; 3: S-Piece
        DB 01H, 02H, 10H, 11H
        DB 01H, 11H, 12H, 22H
        DB 11H, 12H, 20H, 21H
        DB 00H, 10H, 11H, 21H
        ; 4: Z-Piece
        DB 00H, 01H, 11H, 12H
        DB 02H, 11H, 12H, 21H
        DB 10H, 11H, 21H, 22H
        DB 01H, 10H, 11H, 20H
        ; 5: J-Piece
        DB 00H, 10H, 11H, 12H
        DB 01H, 02H, 11H, 21H
        DB 10H, 11H, 12H, 22H
        DB 01H, 11H, 20H, 21H
        ; 6: L-Piece
        DB 02H, 10H, 11H, 12H
        DB 01H, 11H, 21H, 22H
        DB 10H, 11H, 12H, 20H
        DB 00H, 01H, 11H, 21H
`;

class प्रक्रमक_८०८५ {
  constructor() {
    this.स्मृति = new Uint8Array(65536);
    this.पुनःस्थापनम्();
  }

  पुनःस्थापनम्() {
    this.A = 0; this.B = 0; this.C = 0; this.D = 0; this.E = 0; this.H = 0; this.L = 0;
    this.SP = 0xFFFF; this.PC = 0x0800;
    this.S = 0; this.Z = 0; this.AC = 0; this.P = 0; this.CY = 0;
    this.विरामः = false;
    this.निर्देश_गणना = 0;
    this.निवेश_कुञ्जी = 0;
    this.प्राप्ताङ्कः = 0;
    this.स्थितिः = 0;
    this.एलएफएसआर = 0xA7;
    this.फ्रेम_सज्जः = false;
  }

  ध्वजा_अद्यतनम्(मानम्, परिणाम_८ = true) {
    const व = मानम् & 0xFF;
    this.Z = (व === 0) ? 1 : 0;
    this.S = (व & 0x80) ? 1 : 0;
    let सम = 1;
    for (let i = 0; i < 8; i++) if ((व >> i) & 1) सम ^= 1;
    this.P = सम;
    if (!परिणाम_८) this.CY = (मानम् > 0xFF || मानम् < 0) ? 1 : 0;
  }

  एलएफएसआर_अग्रिमम्() {
    const bit = ((this.एलएफएसआर >> 7) ^ (this.एलएफएसआर >> 5) ^ (this.एलएफएसआर >> 4) ^ (this.एलएफएसआर >> 3)) & 1;
    this.एलएफएसआर = ((this.एलएफएसआर << 1) | bit) & 0xFF;
    return this.एलएफएसआर;
  }

  एकल_पदम्() {
    if (this.विरामः) return;
    const op = this.स्मृति[this.PC];
    this.PC = (this.PC + 1) & 0xFFFF;
    this.निर्देश_गणना++;

    const पठ_८ = () => { const v = this.स्मृति[this.PC]; this.PC = (this.PC + 1) & 0xFFFF; return v; };
    const पठ_१६ = () => { const lo = पठ_८(); const hi = पठ_८(); return (hi << 8) | lo; };
    const पञ्जिका_पठ = (r) => {
      switch (r) {
        case 0: return this.B; case 1: return this.C; case 2: return this.D; case 3: return this.E;
        case 4: return this.H; case 5: return this.L; case 6: return this.स्मृति[(this.H << 8) | this.L];
        case 7: return this.A;
      }
    };
    const पञ्जिका_लेख = (r, v) => {
      v &= 0xFF;
      switch (r) {
        case 0: this.B = v; break; case 1: this.C = v; break; case 2: this.D = v; break; case 3: this.E = v; break;
        case 4: this.H = v; break; case 5: this.L = v; break; case 6: this.स्मृति[(this.H << 8) | this.L] = v; break;
        case 7: this.A = v; break;
      }
    };

    if (op === 0x00) return;
    if (op === 0x76) { this.विरामः = true; return; }

    // LXI
    if ((op & 0xCF) === 0x01) {
      const rp = (op >> 4) & 3, val = पठ_१६();
      if (rp === 0) { this.B = val >> 8; this.C = val & 0xFF; }
      else if (rp === 1) { this.D = val >> 8; this.E = val & 0xFF; }
      else if (rp === 2) { this.H = val >> 8; this.L = val & 0xFF; }
      else this.SP = val;
      return;
    }

    // DAD D (0x19) / DAD H (0x29)
    if (op === 0x19 || op === 0x29) {
      const hl = (this.H << 8) | this.L;
      const add = (op === 0x19) ? ((this.D << 8) | this.E) : hl;
      const res = hl + add;
      this.CY = (res > 0xFFFF) ? 1 : 0;
      this.H = (res >> 8) & 0xFF;
      this.L = res & 0xFF;
      return;
    }

    // STAX D (0x12) / LDAX D (0x1A)
    if (op === 0x12) { this.स्मृति[(this.D << 8) | this.E] = this.A; return; }
    if (op === 0x1A) { this.A = this.स्मृति[(this.D << 8) | this.E]; return; }

    // MVI
    if ((op & 0xC7) === 0x06) { पञ्जिका_लेख((op >> 3) & 7, पठ_८()); return; }

    // MOV
    if ((op & 0xC0) === 0x40 && op !== 0x76) {
      पञ्जिका_लेख((op >> 3) & 7, पञ्जिका_पठ(op & 7)); return;
    }

    // INR / DCR
    if ((op & 0xC7) === 0x04) {
      const r = (op >> 3) & 7, v = (पञ्जिका_पठ(r) + 1) & 0xFF;
      पञ्जिका_लेख(r, v); this.ध्वजा_अद्यतनम्(v, true); return;
    }
    if ((op & 0xC7) === 0x05) {
      const r = (op >> 3) & 7, v = (पञ्जिका_पठ(r) - 1) & 0xFF;
      पञ्जिका_लेख(r, v); this.ध्वजा_अद्यतनम्(v, true); return;
    }

    // INX H
    if (op === 0x23) {
      const hl = (((this.H << 8) | this.L) + 1) & 0xFFFF;
      this.H = hl >> 8; this.L = hl & 0xFF; return;
    }

    // STA / LDA
    if (op === 0x32) { this.स्मृति[पठ_१६()] = this.A; return; }
    if (op === 0x3A) { this.A = this.स्मृति[पठ_१६()]; return; }

    // RLC / RRC
    if (op === 0x07) {
      const msb = (this.A >> 7) & 1;
      this.A = ((this.A << 1) | msb) & 0xFF; this.CY = msb; return;
    }
    if (op === 0x0F) {
      const lsb = this.A & 1;
      this.A = ((this.A >> 1) | (lsb << 7)) & 0xFF; this.CY = lsb; return;
    }

    // ADD r (0x80-0x87)
    if ((op & 0xF8) === 0x80) {
      const r = this.A + पञ्जिका_पठ(op & 7);
      this.A = r & 0xFF; this.ध्वजा_अद्यतनम्(r, false); return;
    }

    // ORA r (0xB0-0xB7)
    if ((op & 0xF8) === 0xB0) {
      this.A |= पञ्जिका_पठ(op & 7); this.CY = 0; this.ध्वजा_अद्यतनम्(this.A, true); return;
    }

    // ANI / ADI / CPI
    if (op === 0xE6) { this.A &= पठ_८(); this.CY = 0; this.ध्वजा_अद्यतनम्(this.A, true); return; }
    if (op === 0xC6) { const r = this.A + पठ_८(); this.A = r & 0xFF; this.ध्वजा_अद्यतनम्(r, false); return; }
    if (op === 0xFE) {
      const d = पठ_८(), r = this.A - d;
      this.CY = (this.A < d) ? 1 : 0;
      this.ध्वजा_अद्यतनम्(r & 0xFF, true); return;
    }

    // JMP / JZ / JNZ / JC / JNC
    if (op === 0xC3) { this.PC = पठ_१६(); return; }
    if (op === 0xCA) { const a = पठ_१६(); if (this.Z) this.PC = a; return; }
    if (op === 0xC2) { const a = पठ_१६(); if (!this.Z) this.PC = a; return; }
    if (op === 0xDA) { const a = पठ_१६(); if (this.CY) this.PC = a; return; }
    if (op === 0xD2) { const a = पठ_१६(); if (!this.CY) this.PC = a; return; }

    // CALL / RET
    if (op === 0xCD) {
      const a = पठ_१६();
      this.स्मृति[(this.SP - 1) & 0xFFFF] = (this.PC >> 8) & 0xFF;
      this.स्मृति[(this.SP - 2) & 0xFFFF] = this.PC & 0xFF;
      this.SP = (this.SP - 2) & 0xFFFF;
      this.PC = a; return;
    }
    if (op === 0xC9) {
      const lo = this.स्मृति[this.SP], hi = this.स्मृति[(this.SP + 1) & 0xFFFF];
      this.SP = (this.SP + 2) & 0xFFFF;
      this.PC = (hi << 8) | lo; return;
    }

    // IN / OUT
    if (op === 0xDB) {
      const port = पठ_८();
      if (port === 0x00) { this.A = this.निवेश_कुञ्जी; this.निवेश_कुञ्जी = 0; }
      else if (port === 0x01) { this.A = this.एलएफएसआर_अग्रिमम्(); }
      return;
    }
    if (op === 0xD3) {
      const port = पठ_८();
      if (port === 0x02) this.प्राप्ताङ्कः = this.A;
      else if (port === 0x03) this.स्थितिः = this.A;
      else if (port === 0x04) this.फ्रेम_सज्जः = true;
      return;
    }
  }
}

// Two-Pass 8085 Assembler (with DB support)
function संहिता_संयोजकः(स्रोत) {
  const पङ्क्तयः = स्रोत.split(/\r?\n/);
  const चिह्नानि = {};
  let पता = 0x0800;

  const संख्या_पठनम् = (s) => {
    s = s.trim().toUpperCase();
    if (s.endsWith('H')) return parseInt(s.slice(0, -1), 16);
    if (s.startsWith('0X')) return parseInt(s.slice(2), 16);
    return parseInt(s, 10);
  };

  const आकारः = (mn, ops) => {
    if (mn === 'DB') return ops.length;
    if (['NOP','HLT','RLC','RRC','RET','ORA','ADD','DAD','LDAX','STAX','MOV','INR','DCR','INX'].includes(mn)) return 1;
    if (['MVI','ANI','ADI','CPI','IN','OUT'].includes(mn)) return 2;
    if (['LXI','STA','LDA','JMP','JZ','JNZ','JC','JNC','CALL'].includes(mn)) return 3;
    return 0;
  };

  // Pass 1
  for (const रा of पङ्क्तयः) {
    const स्वच्छ = रा.split(';')[0].trim();
    if (!स्वच्छ) continue;
    let भागः = स्वच्छ;
    if (भागः.includes(':')) {
      const idx = भागः.indexOf(':');
      चिह्नानि[भागः.slice(0, idx).trim().toUpperCase()] = पता;
      भागः = भागः.slice(idx + 1).trim();
      if (!भागः) continue;
    }
    const पद = भागः.split(/[\s,]+/).filter(Boolean);
    const mn = पद[0].toUpperCase();
    if (mn === 'ORG') { पता = संख्या_पठनम्(पद[1]); continue; }
    पता += आकारः(mn, पद.slice(1));
  }

  // Pass 2
  const बाइट्स् = [];
  पता = 0x0800;
  let आरम्भः = 0x0800;

  const मान_प्राप्तिः = (s) => {
    const u = s.trim().toUpperCase();
    if (चिह्नानि[u] !== undefined) return चिह्नानि[u];
    return संख्या_पठनम्(u);
  };

  for (const रा of पङ्क्तयः) {
    const स्वच्छ = रा.split(';')[0].trim();
    if (!स्वच्छ) continue;
    let भागः = स्वच्छ;
    if (भागः.includes(':')) {
      भागः = भागः.slice(भागः.indexOf(':') + 1).trim();
      if (!भागः) continue;
    }
    const पद = भागः.split(/[\s,]+/).filter(Boolean);
    const mn = पद[0].toUpperCase();
    const ops = पद.slice(1);
    if (mn === 'ORG') { पता = संख्या_पठनम्(ops[0]); आरम्भः = पता; continue; }

    const लेख = (b) => { बाइट्स्.push({ addr: पता++, val: b & 0xFF }); };
    const लेख_१६ = (v) => { लेख(v & 0xFF); लेख((v >> 8) & 0xFF); };

    if (mn === 'DB') { for (const op of ops) लेख(मान_प्राप्तिः(op)); }
    else if (mn === 'NOP') लेख(0x00);
    else if (mn === 'HLT') लेख(0x76);
    else if (mn === 'RLC') लेख(0x07);
    else if (mn === 'RRC') लेख(0x0F);
    else if (mn === 'RET') लेख(0xC9);
    else if (mn === 'DAD') लेख(0x09 | (युगल_पञ्जिका[ops[0].toUpperCase()] << 4));
    else if (mn === 'STAX' && ops[0].toUpperCase() === 'D') लेख(0x12);
    else if (mn === 'LDAX' && ops[0].toUpperCase() === 'D') लेख(0x1A);
    else if (mn === 'ADD') लेख(0x80 | पञ्जिका_सङ्केतः[ops[0].toUpperCase()]);
    else if (mn === 'ORA') लेख(0xB0 | पञ्जिका_सङ्केतः[ops[0].toUpperCase()]);
    else if (mn === 'INX' && ops[0].toUpperCase() === 'H') लेख(0x23);
    else if (mn === 'MOV') लेख(0x40 | (पञ्जिका_सङ्केतः[ops[0].toUpperCase()] << 3) | पञ्जिका_सङ्केतः[ops[1].toUpperCase()]);
    else if (mn === 'INR') लेख(0x04 | (पञ्जिका_सङ्केतः[ops[0].toUpperCase()] << 3));
    else if (mn === 'DCR') लेख(0x05 | (पञ्जिका_सङ्केतः[ops[0].toUpperCase()] << 3));
    else if (mn === 'MVI') { लेख(0x06 | (पञ्जिका_सङ्केतः[ops[0].toUpperCase()] << 3)); लेख(मान_प्राप्तिः(ops[1])); }
    else if (mn === 'LXI') { लेख(0x01 | (युगल_पञ्जिका[ops[0].toUpperCase()] << 4)); लेख_१६(मान_प्राप्तिः(ops[1])); }
    else if (mn === 'STA') { लेख(0x32); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'LDA') { लेख(0x3A); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'ANI') { लेख(0xE6); लेख(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'ADI') { लेख(0xC6); लेख(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'CPI') { लेख(0xFE); लेख(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'IN') { लेख(0xDB); लेख(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'OUT') { लेख(0xD3); लेख(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'JMP') { लेख(0xC3); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'JZ') { लेख(0xCA); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'JNZ') { लेख(0xC2); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'JC') { लेख(0xDA); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'JNC') { लेख(0xD2); लेख_१६(मान_प्राप्तिः(ops[0])); }
    else if (mn === 'CALL') { लेख(0xCD); लेख_१६(मान_प्राप्तिः(ops[0])); }
  }

  return { बाइट्स्, आरम्भः };
}

const प्रक्रमकः = new प्रक्रमक_८०८५();
let चालन_अन्तरालम् = null;
let गति_मिलीसेकेण्ड् = 140;

const वर्ण_तालिका = {
  0: '#050814', 1: '#06b6d4', 2: '#f59e0b', 3: '#a855f7',
  4: '#10b981', 5: '#ef4444', 6: '#3b82f6', 7: '#ec4899',
  8: '#334155', 9: '#38bdf8'
};

function प्रदर्शनम्_अद्यतनम्() {
  const canvas = document.getElementById('क्रीडा-चित्रफलकम्');
  const ctx = canvas.getContext('2d');
  const cell = 24;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const val = प्रक्रमकः.स्मृति[0xF000 + (y << 4) + x];
      ctx.fillStyle = वर्ण_तालिका[val] || '#ffffff';
      ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
    }
  }

  const hex2 = (n) => n.toString(16).toUpperCase().padStart(2, '0') + 'H';
  const hex4 = (n) => n.toString(16).toUpperCase().padStart(4, '0') + 'H';
  document.getElementById('पञ्जिका-A').textContent = hex2(प्रक्रमकः.A);
  document.getElementById('पञ्जिका-B').textContent = hex2(प्रक्रमकः.B);
  document.getElementById('पञ्जिका-C').textContent = hex2(प्रक्रमकः.C);
  document.getElementById('पञ्जिका-D').textContent = hex2(प्रक्रमकः.D);
  document.getElementById('पञ्जिका-E').textContent = hex2(प्रक्रमकः.E);
  document.getElementById('पञ्जिका-H').textContent = hex2(प्रक्रमकः.H);
  document.getElementById('पञ्जिका-L').textContent = hex2(प्रक्रमकः.L);
  document.getElementById('पञ्जिका-SP').textContent = hex4(प्रक्रमकः.SP);
  document.getElementById('पञ्जिका-PC').textContent = hex4(प्रक्रमकः.PC);

  document.getElementById('ध्वजा-S').textContent = प्रक्रमकः.S;
  document.getElementById('ध्वजा-Z').textContent = प्रक्रमकः.Z;
  document.getElementById('ध्वजा-AC').textContent = प्रक्रमकः.AC;
  document.getElementById('ध्वजा-P').textContent = प्रक्रमकः.P;
  document.getElementById('ध्वजा-CY').textContent = प्रक्रमकः.CY;

  document.getElementById('चक्र-गणना').textContent = 'INST: ' + प्रक्रमकः.निर्देश_गणना;
  document.getElementById('प्राप्ताङ्क-प्रदर्शनम्').textContent = 'SCORE: ' + प्रक्रमकः.प्राप्ताङ्कः;
  document.getElementById('पोर्ट-00').textContent = hex2(प्रक्रमकः.निवेश_कुञ्जी);
  document.getElementById('पोर्ट-01').textContent = hex2(प्रक्रमकः.एलएफएसआर);
  document.getElementById('पोर्ट-02').textContent = hex2(प्रक्रमकः.प्राप्ताङ्कः);
  document.getElementById('पोर्ट-03').textContent = hex2(प्रक्रमकः.स्थितिः);
  document.getElementById('स्थिति-पाठ्यम्').textContent = प्रक्रमकः.विरामः ? 'CPU: HALTED' : (चालन_अन्तरालम् ? 'CPU: RUNNING' : 'CPU: READY');
}

function संहिता_संयोजनम्() {
  const स्रोत = document.getElementById('संहिता-सम्पादकः').value;
  const { बाइट्स्, आरम्भः } = संहिता_संयोजकः(स्रोत);
  प्रक्रमकः.स्मृति.fill(0);
  प्रक्रमकः.पुनःस्थापनम्();
  प्रक्रमकः.PC = आरम्भः;
  for (const b of बाइट्स्) प्रक्रमकः.स्मृति[b.addr] = b.val;
  document.getElementById('संयोजन-स्थितिः').textContent = `Assembled ${बाइट्स्.length} bytes at ${आरम्भः.toString(16).toUpperCase().padStart(4, '0')}H`;
  प्रदर्शनम्_अद्यतनम्();
}

function एकल_पद_चालनम्() {
  प्रक्रमकः.एकल_पदम्();
  प्रदर्शनम्_अद्यतनम्();
}

function एकल_फ्रेम_चालनम्() {
  प्रक्रमकः.फ्रेम_सज्जः = false;
  let सीमा = 0;
  while (!प्रक्रमकः.फ्रेम_सज्जः && !प्रक्रमकः.विरामः && सीमा < 5000) {
    प्रक्रमकः.एकल_पदम्();
    सीमा++;
  }
  प्रदर्शनम्_अद्यतनम्();
}

function क्रीडा_चालन_विरामः() {
  const btn = document.getElementById('चालन-कुञ्जी');
  if (चालन_अन्तरालम्) {
    clearInterval(चालन_अन्तरालम्);
    चालन_अन्तरालम् = null;
    btn.innerHTML = '&#9654; RUN';
  } else {
    चालन_अन्तरालम् = setInterval(() => {
      if (प्रक्रमकः.विरामः) { क्रीडा_चालन_विरामः(); return; }
      एकल_फ्रेम_चालनम्();
    }, गति_मिलीसेकेण्ड्);
    btn.innerHTML = '&#9208; PAUSE';
  }
  प्रदर्शनम्_अद्यतनम्();
}

function गति_परिवर्तनम्() {
  गति_मिलीसेकेण्ड् = parseInt(document.getElementById('गति-चयनम्').value, 10);
  if (चालन_अन्तरालम्) { क्रीडा_चालन_विरामः(); क्रीडा_चालन_विरामः(); }
}

function क्रीडा_पुनःस्थापनम्() {
  if (चालन_अन्तरालम्) क्रीडा_चालन_विरामः();
  संहिता_संयोजनम्();
}

function निवेश_कुञ्जी_प्रेषणम्(कुञ्जी) {
  प्रक्रमकः.निवेश_कुञ्जी = कुञ्जी;
  प्रदर्शनम्_अद्यतनम्();
}

window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.id === 'संहिता-सम्पादकः') return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); निवेश_कुञ्जी_प्रेषणम्(1); }
  else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); निवेश_कुञ्जी_प्रेषणम्(2); }
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); निवेश_कुञ्जी_प्रेषणम्(3); }
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); निवेश_कुञ्जी_प्रेषणम्(4); }
  else if (e.key === ' ') { e.preventDefault(); क्रीडा_चालन_विरामः(); }
});

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('संहिता-सम्पादकः').value = पूर्वनिर्धारित_संहिता;
  संहिता_संयोजनम्();
});
