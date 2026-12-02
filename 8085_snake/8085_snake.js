/*
 * Intel 8085 Assembly Snake Lab (CPU Core, Two-Pass Assembler, Disassembler, and Hardware Peripherals)
 * All variables, classes, functions, parameters, and element IDs use Sanskrit terms in Devanagari script.
 */

// 8085 Register Encoding Table
const पञ्जिका_सङ्केतः = { B: 0, C: 1, D: 2, E: 3, H: 4, L: 5, M: 6, A: 7 };
const पञ्जिका_सूची = ['B', 'C', 'D', 'E', 'H', 'L', 'M', 'A'];
const युगल_पञ्जिका = { B: 0, BC: 0, D: 1, DE: 1, H: 2, HL: 2, SP: 3 };
const पुश_युगल = { B: 0, BC: 0, D: 1, DE: 1, H: 2, HL: 2, PSW: 3 };
const दिशा_नामानि = ['UP', 'RIGHT', 'DOWN', 'LEFT'];

// Built-in 8085 Assembly Snake ROMs
const पूर्वनिर्धारित_संहिताः = {
  classic: `; ============================================================================
; Intel 8085 Snake ROM - Classic Solid Walls Edition
; Hardware Map:
;   0xF000-0xF0FF : 16x16 Display VRAM (00=Empty, 01=Body, 02=Head, 03=Food)
;   PORT 00H (IN) : Latched Direction (0=UP, 1=RIGHT, 2=DOWN, 3=LEFT)
;   PORT 01H (IN) : Hardware LFSR Random Byte
;   PORT 02H (OUT): Score 7-Segment Display
;   PORT 03H (OUT): Audio / Status (01=Eat, 02=Game Over)
;   PORT 04H (OUT): VSYNC Frame Strobe
; RAM Variables:
;   2000H=HEAD_IDX, 2001H=TAIL_IDX, 2002H=CUR_DIR, 2003H=HEAD_X, 2004H=HEAD_Y
;   2005H=SCORE, 2006H=NEXT_X, 2007H=NEXT_Y, 2100H=RING_X, 2200H=RING_Y
; ============================================================================
        ORG 0800H

START:
        LXI SP, 0FFFFH
        LXI H, 0F000H       ; Clear 256-byte Video RAM
        MVI C, 00H
CLR_VRAM:
        MVI M, 00H
        INX H
        DCR C
        JNZ CLR_VRAM

        ; Initialize 3-segment snake at (6,8), (7,8), (8,8) moving RIGHT
        MVI A, 06H
        STA 2100H           ; RING_X[0] = 6
        MVI A, 07H
        STA 2101H           ; RING_X[1] = 7
        MVI A, 08H
        STA 2102H           ; RING_X[2] = 8
        STA 2003H           ; HEAD_X = 8

        MVI A, 08H
        STA 2200H           ; RING_Y[0] = 8
        STA 2201H           ; RING_Y[1] = 8
        STA 2202H           ; RING_Y[2] = 8
        STA 2004H           ; HEAD_Y = 8

        MVI A, 02H
        STA 2000H           ; HEAD_IDX = 2
        MVI A, 00H
        STA 2001H           ; TAIL_IDX = 0
        STA 2005H           ; SCORE = 0
        OUT 02H             ; Reset score display
        OUT 03H             ; Clear audio/status

        MVI A, 01H
        STA 2002H           ; CUR_DIR = 1 (RIGHT)

        ; Draw initial snake into VRAM (row 8)
        MVI A, 01H
        STA 0F086H          ; Body (6,8)
        STA 0F087H          ; Body (7,8)
        MVI A, 02H
        STA 0F088H          ; Head (8,8)

        CALL SPAWN_FOOD

GAME_LOOP:
        OUT 04H             ; VSYNC: Render frame & wait for next tick

        ; Read direction latch & prevent 180-degree reversal
        IN 00H
        ANI 03H
        MOV C, A            ; C = requested direction
        LDA 2002H           ; A = current direction
        MOV B, A            ; B = old direction
        XRA C               ; Opposite directions differ by 2 (0^2=2, 1^3=2)
        CPI 02H
        JZ KEEP_DIR
        MOV A, C
        STA 2002H
        JMP DIR_OK
KEEP_DIR:
        MOV A, B
DIR_OK:
        ; Compute next head position (D=X, E=Y)
        MOV C, A
        LDA 2003H
        MOV D, A            ; D = HEAD_X
        LDA 2004H
        MOV E, A            ; E = HEAD_Y

        MOV A, C
        CPI 00H
        JZ GO_UP
        CPI 01H
        JZ GO_RIGHT
        CPI 02H
        JZ GO_DOWN
        DCR D               ; 03H = LEFT
        JMP CHECK_BOUNDS
GO_UP:
        DCR E
        JMP CHECK_BOUNDS
GO_RIGHT:
        INR D
        JMP CHECK_BOUNDS
GO_DOWN:
        INR E

CHECK_BOUNDS:
        MOV A, D
        CPI 10H             ; Catches both X=16 (10H) and X=-1 (FFH)
        JNC GAME_OVER
        MOV A, E
        CPI 10H             ; Catches both Y=16 (10H) and Y=-1 (FFH)
        JNC GAME_OVER

        MOV A, D
        STA 2006H           ; Save NEXT_X
        MOV A, E
        STA 2007H           ; Save NEXT_Y

        CALL CALC_VRAM      ; HL = 0F000H + (E << 4) + D
        MOV A, M
        CPI 03H             ; Food?
        JZ ATE_FOOD

        ; Erase tail first so chasing own tail tip is valid
        LDA 2001H           ; TAIL_IDX
        MOV L, A
        INR A
        STA 2001H           ; TAIL_IDX++
        MVI H, 21H
        MOV D, M            ; D = TAIL_X
        INR H
        MOV E, M            ; E = TAIL_Y
        CALL CALC_VRAM
        MVI M, 00H          ; Clear tail pixel

        ; Re-check target cell for body or wall collision
        LDA 2006H
        MOV D, A
        LDA 2007H
        MOV E, A
        CALL CALC_VRAM
        MOV A, M
        CPI 00H
        JNZ GAME_OVER

        CALL ADVANCE_HEAD
        MVI A, 00H
        OUT 03H
        JMP GAME_LOOP

ATE_FOOD:
        MVI A, 01H
        OUT 03H             ; Eat chime
        LDA 2005H
        INR A
        STA 2005H           ; SCORE++
        OUT 02H             ; Update score LED
        CALL ADVANCE_HEAD
        CALL SPAWN_FOOD
        JMP GAME_LOOP

; Demote old head to body, push (NEXT_X, NEXT_Y) to ring buffer, draw new head
ADVANCE_HEAD:
        LDA 2003H
        MOV D, A
        LDA 2004H
        MOV E, A
        CALL CALC_VRAM
        MVI M, 01H          ; Old head becomes body

        LDA 2000H           ; HEAD_IDX++
        INR A
        STA 2000H
        MOV L, A

        LDA 2006H
        MOV D, A
        STA 2003H           ; HEAD_X = NEXT_X
        MVI H, 21H
        MOV M, D            ; RING_X[HEAD_IDX]

        LDA 2007H
        MOV E, A
        STA 2004H           ; HEAD_Y = NEXT_Y
        MVI H, 22H
        MOV M, E            ; RING_Y[HEAD_IDX]

        CALL CALC_VRAM
        MVI M, 02H          ; Draw new head
        RET

; Compute VRAM address HL = 0F000H + (E << 4) + D
CALC_VRAM:
        MOV A, E
        ANI 0FH
        RLC
        RLC
        RLC
        RLC
        ORA D
        MOV L, A
        MVI H, 0F0H
        RET

; Spawn food in an empty VRAM cell using hardware LFSR port 01H
SPAWN_FOOD:
        MVI B, 20H          ; Up to 32 random attempts
FOOD_TRY:
        IN 01H
        ANI 0FH
        MOV D, A
        IN 01H
        ANI 0FH
        MOV E, A
        CALL CALC_VRAM
        MOV A, M
        CPI 00H
        JZ PLACE_FOOD
        DCR B
        JNZ FOOD_TRY

        ; Fallback linear scan if board is nearly full
        LXI H, 0F000H
        MVI C, 00H
FOOD_SCAN:
        MOV A, M
        CPI 00H
        JZ PLACE_FOOD
        INX H
        DCR C
        JNZ FOOD_SCAN
        JMP GAME_OVER       ; Board completely full!
PLACE_FOOD:
        MVI M, 03H
        RET

GAME_OVER:
        MVI A, 02H
        OUT 03H             ; Crash / Game Over signal
        HLT`,

  wrap: `; ============================================================================
; Intel 8085 Snake ROM - Toroidal Wrap-Around Edition
; Edges wrap seamlessly around the 16x16 matrix (D & 0FH, E & 0FH).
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

        MVI A, 06H
        STA 2100H
        MVI A, 07H
        STA 2101H
        MVI A, 08H
        STA 2102H
        STA 2003H

        MVI A, 08H
        STA 2200H
        STA 2201H
        STA 2202H
        STA 2004H

        MVI A, 02H
        STA 2000H
        MVI A, 00H
        STA 2001H
        STA 2005H
        OUT 02H
        OUT 03H

        MVI A, 01H
        STA 2002H

        MVI A, 01H
        STA 0F086H
        STA 0F087H
        MVI A, 02H
        STA 0F088H

        CALL SPAWN_FOOD

GAME_LOOP:
        OUT 04H

        IN 00H
        ANI 03H
        MOV C, A
        LDA 2002H
        MOV B, A
        XRA C
        CPI 02H
        JZ KEEP_DIR
        MOV A, C
        STA 2002H
        JMP DIR_OK
KEEP_DIR:
        MOV A, B
DIR_OK:
        MOV C, A
        LDA 2003H
        MOV D, A
        LDA 2004H
        MOV E, A

        MOV A, C
        CPI 00H
        JZ GO_UP
        CPI 01H
        JZ GO_RIGHT
        CPI 02H
        JZ GO_DOWN
        DCR D
        JMP WRAP_COORDS
GO_UP:
        DCR E
        JMP WRAP_COORDS
GO_RIGHT:
        INR D
        JMP WRAP_COORDS
GO_DOWN:
        INR E

WRAP_COORDS:
        MOV A, D
        ANI 0FH             ; Wrap X modulo 16
        MOV D, A
        STA 2006H
        MOV A, E
        ANI 0FH             ; Wrap Y modulo 16
        MOV E, A
        STA 2007H

        CALL CALC_VRAM
        MOV A, M
        CPI 03H
        JZ ATE_FOOD

        LDA 2001H
        MOV L, A
        INR A
        STA 2001H
        MVI H, 21H
        MOV D, M
        INR H
        MOV E, M
        CALL CALC_VRAM
        MVI M, 00H

        LDA 2006H
        MOV D, A
        LDA 2007H
        MOV E, A
        CALL CALC_VRAM
        MOV A, M
        CPI 00H
        JNZ GAME_OVER

        CALL ADVANCE_HEAD
        MVI A, 00H
        OUT 03H
        JMP GAME_LOOP

ATE_FOOD:
        MVI A, 01H
        OUT 03H
        LDA 2005H
        INR A
        STA 2005H
        OUT 02H
        CALL ADVANCE_HEAD
        CALL SPAWN_FOOD
        JMP GAME_LOOP

ADVANCE_HEAD:
        LDA 2003H
        MOV D, A
        LDA 2004H
        MOV E, A
        CALL CALC_VRAM
        MVI M, 01H

        LDA 2000H
        INR A
        STA 2000H
        MOV L, A

        LDA 2006H
        MOV D, A
        STA 2003H
        MVI H, 21H
        MOV M, D

        LDA 2007H
        MOV E, A
        STA 2004H
        MVI H, 22H
        MOV M, E

        CALL CALC_VRAM
        MVI M, 02H
        RET

CALC_VRAM:
        MOV A, E
        ANI 0FH
        RLC
        RLC
        RLC
        RLC
        ORA D
        MOV L, A
        MVI H, 0F0H
        RET

SPAWN_FOOD:
        MVI B, 20H
FOOD_TRY:
        IN 01H
        ANI 0FH
        MOV D, A
        IN 01H
        ANI 0FH
        MOV E, A
        CALL CALC_VRAM
        MOV A, M
        CPI 00H
        JZ PLACE_FOOD
        DCR B
        JNZ FOOD_TRY

        LXI H, 0F000H
        MVI C, 00H
FOOD_SCAN:
        MOV A, M
        CPI 00H
        JZ PLACE_FOOD
        INX H
        DCR C
        JNZ FOOD_SCAN
        JMP GAME_OVER
PLACE_FOOD:
        MVI M, 03H
        RET

GAME_OVER:
        MVI A, 02H
        OUT 03H
        HLT`,

  maze: `; ============================================================================
; Intel 8085 Snake ROM - Obstacle Arena Edition
; Places 04H wall blocks in VRAM alongside solid outer borders.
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

        ; Draw inner arena obstacles (VRAM value 04H = Wall)
        MVI A, 04H
        STA 0F033H          ; (3,3)
        STA 0F034H          ; (4,3)
        STA 0F043H          ; (3,4)
        STA 0F03CH          ; (12,3)
        STA 0F03BH          ; (11,3)
        STA 0F04CH          ; (12,4)
        STA 0F0C3H          ; (3,12)
        STA 0F0C4H          ; (4,12)
        STA 0F0B3H          ; (3,11)
        STA 0F0CCH          ; (12,12)
        STA 0F0CBH          ; (11,12)
        STA 0F0BCH          ; (12,11)
        STA 0F057H          ; (7,5)
        STA 0F058H          ; (8,5)
        STA 0F0A7H          ; (7,10)
        STA 0F0A8H          ; (8,10)

        MVI A, 06H
        STA 2100H
        MVI A, 07H
        STA 2101H
        MVI A, 08H
        STA 2102H
        STA 2003H

        MVI A, 08H
        STA 2200H
        STA 2201H
        STA 2202H
        STA 2004H

        MVI A, 02H
        STA 2000H
        MVI A, 00H
        STA 2001H
        STA 2005H
        OUT 02H
        OUT 03H

        MVI A, 01H
        STA 2002H

        MVI A, 01H
        STA 0F086H
        STA 0F087H
        MVI A, 02H
        STA 0F088H

        CALL SPAWN_FOOD

GAME_LOOP:
        OUT 04H

        IN 00H
        ANI 03H
        MOV C, A
        LDA 2002H
        MOV B, A
        XRA C
        CPI 02H
        JZ KEEP_DIR
        MOV A, C
        STA 2002H
        JMP DIR_OK
KEEP_DIR:
        MOV A, B
DIR_OK:
        MOV C, A
        LDA 2003H
        MOV D, A
        LDA 2004H
        MOV E, A

        MOV A, C
        CPI 00H
        JZ GO_UP
        CPI 01H
        JZ GO_RIGHT
        CPI 02H
        JZ GO_DOWN
        DCR D
        JMP CHECK_BOUNDS
GO_UP:
        DCR E
        JMP CHECK_BOUNDS
GO_RIGHT:
        INR D
        JMP CHECK_BOUNDS
GO_DOWN:
        INR E

CHECK_BOUNDS:
        MOV A, D
        CPI 10H
        JNC GAME_OVER
        MOV A, E
        CPI 10H
        JNC GAME_OVER

        MOV A, D
        STA 2006H
        MOV A, E
        STA 2007H

        CALL CALC_VRAM
        MOV A, M
        CPI 03H
        JZ ATE_FOOD

        LDA 2001H
        MOV L, A
        INR A
        STA 2001H
        MVI H, 21H
        MOV D, M
        INR H
        MOV E, M
        CALL CALC_VRAM
        MVI M, 00H

        LDA 2006H
        MOV D, A
        LDA 2007H
        MOV E, A
        CALL CALC_VRAM
        MOV A, M
        CPI 00H
        JNZ GAME_OVER

        CALL ADVANCE_HEAD
        MVI A, 00H
        OUT 03H
        JMP GAME_LOOP

ATE_FOOD:
        MVI A, 01H
        OUT 03H
        LDA 2005H
        INR A
        STA 2005H
        OUT 02H
        CALL ADVANCE_HEAD
        CALL SPAWN_FOOD
        JMP GAME_LOOP

ADVANCE_HEAD:
        LDA 2003H
        MOV D, A
        LDA 2004H
        MOV E, A
        CALL CALC_VRAM
        MVI M, 01H

        LDA 2000H
        INR A
        STA 2000H
        MOV L, A

        LDA 2006H
        MOV D, A
        STA 2003H
        MVI H, 21H
        MOV M, D

        LDA 2007H
        MOV E, A
        STA 2004H
        MVI H, 22H
        MOV M, E

        CALL CALC_VRAM
        MVI M, 02H
        RET

CALC_VRAM:
        MOV A, E
        ANI 0FH
        RLC
        RLC
        RLC
        RLC
        ORA D
        MOV L, A
        MVI H, 0F0H
        RET

SPAWN_FOOD:
        MVI B, 20H
FOOD_TRY:
        IN 01H
        ANI 0FH
        MOV D, A
        IN 01H
        ANI 0FH
        MOV E, A
        CALL CALC_VRAM
        MOV A, M
        CPI 00H
        JZ PLACE_FOOD
        DCR B
        JNZ FOOD_TRY

        LXI H, 0F000H
        MVI C, 00H
FOOD_SCAN:
        MOV A, M
        CPI 00H
        JZ PLACE_FOOD
        INX H
        DCR C
        JNZ FOOD_SCAN
        JMP GAME_OVER
PLACE_FOOD:
        MVI M, 03H
        RET

GAME_OVER:
        MVI A, 02H
        OUT 03H
        HLT`
};

// ============================================================================
// Intel 8085 Microprocessor Core Class
// ============================================================================
class अष्टशून्यपञ्चाशीति_प्रक्रमकः {
  constructor() {
    this.स्मृति = new Uint8Array(65536);
    this.निवेशद्वाराणि = new Uint8Array(256);
    this.निर्गमद्वाराणि = new Uint8Array(256);
    this.निर्गम_प्रतिक्रिया = null;
    this.निवेश_प्रतिक्रिया = null;
    this.पुनःस्थापनम्(0x0800);
  }

  पुनःस्थापनम्(प्रारम्भ_पता = 0x0800) {
    this.पञ्जिका = {
      A: 0x00, B: 0x00, C: 0x00, D: 0x00,
      E: 0x00, H: 0x00, L: 0x00,
      SP: 0xFFFF, PC: प्रारम्भ_पता & 0xFFFF
    };
    this.ध्वजाः = { S: 0, Z: 0, AC: 0, P: 0, CY: 0 };
    this.विरामः = false;
    this.चक्र_गणना = 0;
    this.अन्तिम_सङ्केतः = 0x00;
    this.फ्रेम_सङ्केतः = false;
  }

  समता_जाँचः(मानम्) {
    let संख्या = मानम् & 0xFF;
    let गणकः = 0;
    while (संख्या !== 0) {
      गणकः += संख्या & 1;
      संख्या >>>= 1;
    }
    return (गणकः & 1) === 0 ? 1 : 0;
  }

  पञ्जिका_प्राप्तिः(सङ्केतः) {
    const नाम = पञ्जिका_सूची[सङ्केतः];
    if (नाम === 'M') {
      return this.स्मृति[((this.पञ्जिका.H << 8) | this.पञ्जिका.L) & 0xFFFF];
    }
    return this.पञ्जिका[नाम];
  }

  पञ्जिका_स्थापनम्(सङ्केतः, मानम्) {
    const बाइट = मानम् & 0xFF;
    const नाम = पञ्जिका_सूची[सङ्केतः];
    if (नाम === 'M') {
      this.स्मृति[((this.पञ्जिका.H << 8) | this.पञ्जिका.L) & 0xFFFF] = बाइट;
    } else {
      this.पञ्जिका[नाम] = बाइट;
    }
  }

  युगल_प्राप्तिः(सङ्केतः) {
    switch (सङ्केतः) {
      case 0: return (this.पञ्जिका.B << 8) | this.पञ्जिका.C;
      case 1: return (this.पञ्जिका.D << 8) | this.पञ्जिका.E;
      case 2: return (this.पञ्जिका.H << 8) | this.पञ्जिका.L;
      case 3: return this.पञ्जिका.SP;
      default: return 0;
    }
  }

  युगल_स्थापनम्(सङ्केतः, मानम्) {
    const षोडश = मानम् & 0xFFFF;
    const उच्च = (षोडश >> 8) & 0xFF;
    const निम्न = षोडश & 0xFF;
    switch (सङ्केतः) {
      case 0: this.पञ्जिका.B = उच्च; this.पञ्जिका.C = निम्न; break;
      case 1: this.पञ्जिका.D = उच्च; this.पञ्जिका.E = निम्न; break;
      case 2: this.पञ्जिका.H = उच्च; this.पञ्जिका.L = निम्न; break;
      case 3: this.पञ्जिका.SP = षोडश; break;
    }
  }

  अङ्कगणित_ध्वजाः(योगः, पूर्व_क, द्वितीयाङ्कः, व्यवकलनम् = false, वह_निवेशः = 0) {
    const परिणामः = योगः & 0xFF;
    this.ध्वजाः.Z = परिणामः === 0 ? 1 : 0;
    this.ध्वजाः.S = (परिणामः & 0x80) ? 1 : 0;
    this.ध्वजाः.P = this.समता_जाँचः(परिणामः);
    if (!व्यवकलनम्) {
      this.ध्वजाः.CY = योगः > 0xFF ? 1 : 0;
      this.ध्वजाः.AC = ((पूर्व_क & 0x0F) + (द्वितीयाङ्कः & 0x0F) + वह_निवेशः) > 0x0F ? 1 : 0;
    } else {
      const कुल_ह्रासः = द्वितीयाङ्कः + वह_निवेशः;
      this.ध्वजाः.CY = पूर्व_क < कुल_ह्रासः ? 1 : 0;
      const पूरकम् = (~द्वितीयाङ्कः) & 0xFF;
      this.ध्वजाः.AC = ((पूर्व_क & 0x0F) + (पूरकम् & 0x0F) + (1 - वह_निवेशः)) > 0x0F ? 1 : 0;
    }
  }

  तर्क_ध्वजाः(परिणामः, अर्ध_वहः = 0) {
    const अष्टबिट् = परिणामः & 0xFF;
    this.ध्वजाः.Z = अष्टबिट् === 0 ? 1 : 0;
    this.ध्वजाः.S = (अष्टबिट् & 0x80) ? 1 : 0;
    this.ध्वजाः.P = this.समता_जाँचः(अष्टबिट्);
    this.ध्वजाः.CY = 0;
    this.ध्वजाः.AC = अर्ध_वहः ? 1 : 0;
  }

  अग्रिम_बाइट() {
    const मानम् = this.स्मृति[this.पञ्जिका.PC];
    this.पञ्जिका.PC = (this.पञ्जिका.PC + 1) & 0xFFFF;
    return मानम्;
  }

  अग्रिम_द्विबाइट() {
    const निम्न = this.अग्रिम_बाइट();
    const उच्च = this.अग्रिम_बाइट();
    return (उच्च << 8) | निम्न;
  }

  स्तूप_प्रवेशः(मानम्) {
    this.पञ्जिका.SP = (this.पञ्जिका.SP - 1) & 0xFFFF;
    this.स्मृति[this.पञ्जिका.SP] = (मानम् >> 8) & 0xFF;
    this.पञ्जिका.SP = (this.पञ्जिका.SP - 1) & 0xFFFF;
    this.स्मृति[this.पञ्जिका.SP] = मानम् & 0xFF;
  }

  स्तूप_निर्गमनम्() {
    const निम्न = this.स्मृति[this.पञ्जिका.SP];
    this.पञ्जिका.SP = (this.पञ्जिका.SP + 1) & 0xFFFF;
    const उच्च = this.स्मृति[this.पञ्जिका.SP];
    this.पञ्जिका.SP = (this.पञ्जिका.SP + 1) & 0xFFFF;
    return (उच्च << 8) | निम्न;
  }

  शर्त_सत्यापनम्(शर्त_सङ्केतः) {
    switch (शर्त_सङ्केतः) {
      case 0: return this.ध्वजाः.Z === 0;  // NZ
      case 1: return this.ध्वजाः.Z === 1;  // Z
      case 2: return this.ध्वजाः.CY === 0; // NC
      case 3: return this.ध्वजाः.CY === 1; // C
      case 4: return this.ध्वजाः.P === 0;  // PO
      case 5: return this.ध्वजाः.P === 1;  // PE
      case 6: return this.ध्वजाः.S === 0;  // P
      case 7: return this.ध्वजाः.S === 1;  // M
      default: return false;
    }
  }

  संकलनम्_तर्कः(मूल्यम्, वहः = 0) {
    const पूर्व_क = this.पञ्जिका.A;
    const योगः = पूर्व_क + मूल्यम् + वहः;
    this.पञ्जिका.A = योगः & 0xFF;
    this.अङ्कगणित_ध्वजाः(योगः, पूर्व_क, मूल्यम्, false, वहः);
  }

  व्यवकलनम्_तर्कः(मूल्यम्, वहः = 0) {
    const पूर्व_क = this.पञ्जिका.A;
    const शेषः = (पूर्व_क - मूल्यम् - वहः) & 0xFF;
    this.पञ्जिका.A = शेषः;
    this.अङ्कगणित_ध्वजाः(शेषः, पूर्व_क, मूल्यम्, true, वहः);
  }

  तुलना_तर्कः(मूल्यम्) {
    const पूर्व_क = this.पञ्जिका.A;
    const शेषः = (पूर्व_क - मूल्यम्) & 0xFF;
    this.अङ्कगणित_ध्वजाः(शेषः, पूर्व_क, मूल्यम्, true, 0);
  }

  अङ्कगणित_वर्गः(क्रिया, मूल्यम्) {
    switch (क्रिया) {
      case 0: this.संकलनम्_तर्कः(मूल्यम्, 0); break;
      case 1: this.संकलनम्_तर्कः(मूल्यम्, this.ध्वजाः.CY); break;
      case 2: this.व्यवकलनम्_तर्कः(मूल्यम्, 0); break;
      case 3: this.व्यवकलनम्_तर्कः(मूल्यम्, this.ध्वजाः.CY); break;
      case 4: {
        const परिणामः = this.पञ्जिका.A & मूल्यम्;
        this.पञ्जिका.A = परिणामः;
        this.तर्क_ध्वजाः(परिणामः, 1);
        break;
      }
      case 5: {
        const परिणामः = this.पञ्जिका.A ^ मूल्यम्;
        this.पञ्जिका.A = परिणामः;
        this.तर्क_ध्वजाः(परिणामः, 0);
        break;
      }
      case 6: {
        const परिणामः = this.पञ्जिका.A | मूल्यम्;
        this.पञ्जिका.A = परिणामः;
        this.तर्क_ध्वजाः(परिणामः, 0);
        break;
      }
      case 7: this.तुलना_तर्कः(मूल्यम्); break;
    }
  }

  दशमलव_समायोजनम्() {
    let संयोजनम् = 0;
    let नव_वहः = this.ध्वजाः.CY;
    const निम्न_अर्ध = this.पञ्जिका.A & 0x0F;
    if (निम्न_अर्ध > 9 || this.ध्वजाः.AC === 1) {
      संयोजनम् += 0x06;
    }
    const उच्च_अर्ध = (this.पञ्जिका.A >> 4) & 0x0F;
    if (उच्च_अर्ध > 9 || this.ध्वजाः.CY === 1 || (उच्च_अर्ध >= 9 && निम्न_अर्ध > 9)) {
      संयोजनम् += 0x60;
      नव_वहः = 1;
    }
    const पूर्व_क = this.पञ्जिका.A;
    const योगः = पूर्व_क + संयोजनम्;
    this.पञ्जिका.A = योगः & 0xFF;
    this.ध्वजाः.AC = ((पूर्व_क & 0x0F) + (संयोजनम् & 0x0F)) > 0x0F ? 1 : 0;
    this.ध्वजाः.CY = नव_वहः;
    this.ध्वजाः.Z = this.पञ्जिका.A === 0 ? 1 : 0;
    this.ध्वजाः.S = (this.पञ्जिका.A & 0x80) ? 1 : 0;
    this.ध्वजाः.P = this.समता_जाँचः(this.पञ्जिका.A);
  }

  एक_पद_चालनम्() {
    if (this.विरामः) return 0;

    const कूटः = this.अग्रिम_बाइट();
    this.अन्तिम_सङ्केतः = कूटः;
    let चक्राणि = 4;

    if (कूटः === 0x00) {
      चक्राणि = 4; // NOP
    } else if (कूटः === 0x76) {
      this.विरामः = true;
      चक्राणि = 5; // HLT
    } else if (कूटः >= 0x40 && कूटः <= 0x7F) {
      // MOV d, s
      const गन्तव्यम् = (कूटः >> 3) & 0x07;
      const स्रोतः = कूटः & 0x07;
      const मानम् = this.पञ्जिका_प्राप्तिः(स्रोतः);
      this.पञ्जिका_स्थापनम्(गन्तव्यम्, मानम्);
      चक्राणि = (गन्तव्यम् === 6 || स्रोतः === 6) ? 7 : 4;
    } else if (कूटः >= 0x80 && कूटः <= 0xBF) {
      // ADD..CMP r/M
      const क्रिया = (कूटः >> 3) & 0x07;
      const स्रोतः = कूटः & 0x07;
      const मानम् = this.पञ्जिका_प्राप्तिः(स्रोतः);
      this.अङ्कगणित_वर्गः(क्रिया, मानम्);
      चक्राणि = स्रोतः === 6 ? 7 : 4;
    } else if ((कूटः & 0xC7) === 0x06) {
      // MVI r, d8
      const गन्तव्यम् = (कूटः >> 3) & 0x07;
      const मानम् = this.अग्रिम_बाइट();
      this.पञ्जिका_स्थापनम्(गन्तव्यम्, मानम्);
      चक्राणि = गन्तव्यम् === 6 ? 10 : 7;
    } else if ((कूटः & 0xC7) === 0x04) {
      // INR r/M (CY unaffected)
      const गन्तव्यम् = (कूटः >> 3) & 0x07;
      const पूर्वम् = this.पञ्जिका_प्राप्तिः(गन्तव्यम्);
      const नवम् = (पूर्वम् + 1) & 0xFF;
      this.पञ्जिका_स्थापनम्(गन्तव्यम्, नवम्);
      this.ध्वजाः.Z = नवम् === 0 ? 1 : 0;
      this.ध्वजाः.S = (नवम् & 0x80) ? 1 : 0;
      this.ध्वजाः.P = this.समता_जाँचः(नवम्);
      this.ध्वजाः.AC = (पूर्वम् & 0x0F) === 0x0F ? 1 : 0;
      चक्राणि = गन्तव्यम् === 6 ? 10 : 4;
    } else if ((कूटः & 0xC7) === 0x05) {
      // DCR r/M (CY unaffected)
      const गन्तव्यम् = (कूटः >> 3) & 0x07;
      const पूर्वम् = this.पञ्जिका_प्राप्तिः(गन्तव्यम्);
      const नवम् = (पूर्वम् - 1) & 0xFF;
      this.पञ्जिका_स्थापनम्(गन्तव्यम्, नवम्);
      this.ध्वजाः.Z = नवम् === 0 ? 1 : 0;
      this.ध्वजाः.S = (नवम् & 0x80) ? 1 : 0;
      this.ध्वजाः.P = this.समता_जाँचः(नवम्);
      this.ध्वजाः.AC = (पूर्वम् & 0x0F) === 0x00 ? 0 : 1;
      चक्राणि = गन्तव्यम् === 6 ? 10 : 4;
    } else if ((कूटः & 0xCF) === 0x01) {
      // LXI rp, d16
      const युगलम् = (कूटः >> 4) & 0x03;
      this.युगल_स्थापनम्(युगलम्, this.अग्रिम_द्विबाइट());
      चक्राणि = 10;
    } else if ((कूटः & 0xCF) === 0x03) {
      // INX rp
      const युगलम् = (कूटः >> 4) & 0x03;
      this.युगल_स्थापनम्(युगलम्, (this.युगल_प्राप्तिः(युगलम्) + 1) & 0xFFFF);
      चक्राणि = 6;
    } else if ((कूटः & 0xCF) === 0x0B) {
      // DCX rp
      const युगलम् = (कूटः >> 4) & 0x03;
      this.युगल_स्थापनम्(युगलम्, (this.युगल_प्राप्तिः(युगलम्) - 1) & 0xFFFF);
      चक्राणि = 6;
    } else if ((कूटः & 0xCF) === 0x09) {
      // DAD rp
      const युगलम् = (कूटः >> 4) & 0x03;
      const योगः = this.युगल_प्राप्तिः(2) + this.युगल_प्राप्तिः(युगलम्);
      this.ध्वजाः.CY = योगः > 0xFFFF ? 1 : 0;
      this.युगल_स्थापनम्(2, योगः & 0xFFFF);
      चक्राणि = 10;
    } else if ((कूटः & 0xC7) === 0xC6) {
      // ADI..CPI d8
      const क्रिया = (कूटः >> 3) & 0x07;
      this.अङ्कगणित_वर्गः(क्रिया, this.अग्रिम_बाइट());
      चक्राणि = 7;
    } else if ((कूटः & 0xC7) === 0xC2) {
      // Jcond addr
      const शर्त = (कूटः >> 3) & 0x07;
      const पता = this.अग्रिम_द्विबाइट();
      if (this.शर्त_सत्यापनम्(शर्त)) {
        this.पञ्जिका.PC = पता;
        चक्राणि = 10;
      } else {
        चक्राणि = 7;
      }
    } else if ((कूटः & 0xC7) === 0xC4) {
      // Ccond addr
      const शर्त = (कूटः >> 3) & 0x07;
      const पता = this.अग्रिम_द्विबाइट();
      if (this.शर्त_सत्यापनम्(शर्त)) {
        this.स्तूप_प्रवेशः(this.पञ्जिका.PC);
        this.पञ्जिका.PC = पता;
        चक्राणि = 18;
      } else {
        चक्राणि = 9;
      }
    } else if ((कूटः & 0xC7) === 0xC0) {
      // Rcond
      const शर्त = (कूटः >> 3) & 0x07;
      if (this.शर्त_सत्यापनम्(शर्त)) {
        this.पञ्जिका.PC = this.स्तूप_निर्गमनम्();
        चक्राणि = 12;
      } else {
        चक्राणि = 6;
      }
    } else if ((कूटः & 0xC7) === 0xC7) {
      // RST n
      const संख्या = (कूटः >> 3) & 0x07;
      this.स्तूप_प्रवेशः(this.पञ्जिका.PC);
      this.पञ्जिका.PC = संख्या * 8;
      चक्राणि = 12;
    } else {
      switch (कूटः) {
        case 0x02: // STAX B
          this.स्मृति[this.युगल_प्राप्तिः(0)] = this.पञ्जिका.A;
          चक्राणि = 7;
          break;
        case 0x12: // STAX D
          this.स्मृति[this.युगल_प्राप्तिः(1)] = this.पञ्जिका.A;
          चक्राणि = 7;
          break;
        case 0x0A: // LDAX B
          this.पञ्जिका.A = this.स्मृति[this.युगल_प्राप्तिः(0)];
          चक्राणि = 7;
          break;
        case 0x1A: // LDAX D
          this.पञ्जिका.A = this.स्मृति[this.युगल_प्राप्तिः(1)];
          चक्राणि = 7;
          break;
        case 0x32: { // STA addr
          const पता = this.अग्रिम_द्विबाइट();
          this.स्मृति[पता] = this.पञ्जिका.A;
          चक्राणि = 13;
          break;
        }
        case 0x3A: { // LDA addr
          const पता = this.अग्रिम_द्विबाइट();
          this.पञ्जिका.A = this.स्मृति[पता];
          चक्राणि = 13;
          break;
        }
        case 0x22: { // SHLD addr
          const पता = this.अग्रिम_द्विबाइट();
          this.स्मृति[पता] = this.पञ्जिका.L;
          this.स्मृति[(पता + 1) & 0xFFFF] = this.पञ्जिका.H;
          चक्राणि = 16;
          break;
        }
        case 0x2A: { // LHLD addr
          const पता = this.अग्रिम_द्विबाइट();
          this.पञ्जिका.L = this.स्मृति[पता];
          this.पञ्जिका.H = this.स्मृति[(पता + 1) & 0xFFFF];
          चक्राणि = 16;
          break;
        }
        case 0xEB: { // XCHG
          const अस्थायी_द = this.पञ्जिका.D;
          const अस्थायी_इ = this.पञ्जिका.E;
          this.पञ्जिका.D = this.पञ्जिका.H;
          this.पञ्जिका.E = this.पञ्जिका.L;
          this.पञ्जिका.H = अस्थायी_द;
          this.पञ्जिका.L = अस्थायी_इ;
          चक्राणि = 4;
          break;
        }
        case 0x07: { // RLC
          const उच्च = (this.पञ्जिका.A >> 7) & 1;
          this.पञ्जिका.A = ((this.पञ्जिका.A << 1) | उच्च) & 0xFF;
          this.ध्वजाः.CY = उच्च;
          चक्राणि = 4;
          break;
        }
        case 0x0F: { // RRC
          const निम्न = this.पञ्जिका.A & 1;
          this.पञ्जिका.A = ((this.पञ्जिका.A >> 1) | (निम्न << 7)) & 0xFF;
          this.ध्वजाः.CY = निम्न;
          चक्राणि = 4;
          break;
        }
        case 0x17: { // RAL
          const उच्च = (this.पञ्जिका.A >> 7) & 1;
          this.पञ्जिका.A = ((this.पञ्जिका.A << 1) | this.ध्वजाः.CY) & 0xFF;
          this.ध्वजाः.CY = उच्च;
          चक्राणि = 4;
          break;
        }
        case 0x1F: { // RAR
          const निम्न = this.पञ्जिका.A & 1;
          this.पञ्जिका.A = ((this.पञ्जिका.A >> 1) | (this.ध्वजाः.CY << 7)) & 0xFF;
          this.ध्वजाः.CY = निम्न;
          चक्राणि = 4;
          break;
        }
        case 0x27: // DAA
          this.दशमलव_समायोजनम्();
          चक्राणि = 4;
          break;
        case 0x2F: // CMA
          this.पञ्जिका.A = (~this.पञ्जिका.A) & 0xFF;
          चक्राणि = 4;
          break;
        case 0x37: // STC
          this.ध्वजाः.CY = 1;
          चक्राणि = 4;
          break;
        case 0x3F: // CMC
          this.ध्वजाः.CY = this.ध्वजाः.CY ? 0 : 1;
          चक्राणि = 4;
          break;
        case 0xC3: // JMP addr
          this.पञ्जिका.PC = this.अग्रिम_द्विबाइट();
          चक्राणि = 10;
          break;
        case 0xCD: { // CALL addr
          const पता = this.अग्रिम_द्विबाइट();
          this.स्तूप_प्रवेशः(this.पञ्जिका.PC);
          this.पञ्जिका.PC = पता;
          चक्राणि = 18;
          break;
        }
        case 0xC9: // RET
          this.पञ्जिका.PC = this.स्तूप_निर्गमनम्();
          चक्राणि = 10;
          break;
        case 0xE9: // PCHL
          this.पञ्जिका.PC = this.युगल_प्राप्तिः(2);
          चक्राणि = 6;
          break;
        case 0xF9: // SPHL
          this.पञ्जिका.SP = this.युगल_प्राप्तिः(2);
          चक्राणि = 6;
          break;
        case 0xE3: { // XTHL
          const निम्न = this.स्मृति[this.पञ्जिका.SP];
          const उच्च = this.स्मृति[(this.पञ्जिका.SP + 1) & 0xFFFF];
          this.स्मृति[this.पञ्जिका.SP] = this.पञ्जिका.L;
          this.स्मृति[(this.पञ्जिका.SP + 1) & 0xFFFF] = this.पञ्जिका.H;
          this.पञ्जिका.L = निम्न;
          this.पञ्जिका.H = उच्च;
          चक्राणि = 16;
          break;
        }
        case 0xC5: this.स्तूप_प्रवेशः(this.युगल_प्राप्तिः(0)); चक्राणि = 12; break;
        case 0xD5: this.स्तूप_प्रवेशः(this.युगल_प्राप्तिः(1)); चक्राणि = 12; break;
        case 0xE5: this.स्तूप_प्रवेशः(this.युगल_प्राप्तिः(2)); चक्राणि = 12; break;
        case 0xF5: { // PUSH PSW
          const ध्वज_बाइट =
            (this.ध्वजाः.S << 7) |
            (this.ध्वजाः.Z << 6) |
            (this.ध्वजाः.AC << 4) |
            (this.ध्वजाः.P << 2) |
            0x02 |
            this.ध्वजाः.CY;
          this.स्तूप_प्रवेशः((this.पञ्जिका.A << 8) | ध्वज_बाइट);
          चक्राणि = 12;
          break;
        }
        case 0xC1: this.युगल_स्थापनम्(0, this.स्तूप_निर्गमनम्()); चक्राणि = 10; break;
        case 0xD1: this.युगल_स्थापनम्(1, this.स्तूप_निर्गमनम्()); चक्राणि = 10; break;
        case 0xE1: this.युगल_स्थापनम्(2, this.स्तूप_निर्गमनम्()); चक्राणि = 10; break;
        case 0xF1: { // POP PSW
          const मानम् = this.स्तूप_निर्गमनम्();
          this.पञ्जिका.A = (मानम् >> 8) & 0xFF;
          const ध्वज_बाइट = मानम् & 0xFF;
          this.ध्वजाः.S = (ध्वज_बाइट >> 7) & 1;
          this.ध्वजाः.Z = (ध्वज_बाइट >> 6) & 1;
          this.ध्वजाः.AC = (ध्वज_बाइट >> 4) & 1;
          this.ध्वजाः.P = (ध्वज_बाइट >> 2) & 1;
          this.ध्वजाः.CY = ध्वज_बाइट & 1;
          चक्राणि = 10;
          break;
        }
        case 0xDB: { // IN port
          const द्वारम् = this.अग्रिम_बाइट();
          const मानम् = this.निवेश_प्रतिक्रिया ? this.निवेश_प्रतिक्रिया(द्वारम्) : this.निवेशद्वाराणि[द्वारम्];
          this.पञ्जिका.A = मानम् & 0xFF;
          this.निवेशद्वाराणि[द्वारम्] = this.पञ्जिका.A;
          चक्राणि = 10;
          break;
        }
        case 0xD3: { // OUT port
          const द्वारम् = this.अग्रिम_बाइट();
          this.निर्गमद्वाराणि[द्वारम्] = this.पञ्जिका.A;
          if (द्वारम् === 0x04) {
            this.फ्रेम_सङ्केतः = true;
          }
          if (this.निर्गम_प्रतिक्रिया) {
            this.निर्गम_प्रतिक्रिया(द्वारम्, this.पञ्जिका.A);
          }
          चक्राणि = 10;
          break;
        }
        case 0xF3: // DI
        case 0xFB: // EI
        case 0x20: // RIM
        case 0x30: // SIM
          चक्राणि = 4;
          break;
        default:
          this.विरामः = true;
          return 0;
      }
    }

    this.चक्र_गणना += चक्राणि;
    return चक्राणि;
  }
}

// ============================================================================
// Two-Pass Intel 8085 Assembler
// ============================================================================
class अष्टशून्यपञ्चाशीति_संयोजकः {
  static संख्या_विश्लेषणम्(पदम्, प्रतीकानि = {}) {
    const स्वच्छम् = पदम्.trim();
    if (!स्वच्छम्) throw new Error('Empty operand');

    const बृहत् = स्वच्छम्.toUpperCase();
    if (Object.prototype.hasOwnProperty.call(प्रतीकानि, बृहत्)) {
      return प्रतीकानि[बृहत्];
    }

    if (/^0[xX][0-9A-Fa-f]+$/.test(स्वच्छम्)) {
      return parseInt(स्वच्छम्, 16);
    }
    if (/^[0-9][0-9A-Fa-f]*[Hh]$/.test(स्वच्छम्)) {
      return parseInt(स्वच्छम्.slice(0, -1), 16);
    }
    if (/^[01]+[Bb]$/.test(स्वच्छम्)) {
      return parseInt(स्वच्छम्.slice(0, -1), 2);
    }
    if (/^[0-7]+[OoQq]$/.test(स्वच्छम्)) {
      return parseInt(स्वच्छम्.slice(0, -1), 8);
    }
    if (/^-?\d+$/.test(स्वच्छम्)) {
      return parseInt(स्वच्छम्, 10) & 0xFFFF;
    }
    throw new Error(`Unknown symbol or invalid literal '${स्वच्छम्}'`);
  }

  static पंक्ति_विभाजनम्(पंक्तिः) {
    const टिप्पणी_रहितम् = पंक्तिः.split(';')[0].trim();
    if (!टिप्पणी_रहितम्) return { लेबलम्: null, निर्देशः: null, भागाः: [] };

    let शेषम् = टिप्पणी_रहितम्;
    let लेबलम् = null;
    const कोलन = शेषम्.indexOf(':');
    if (कोलन !== -1) {
      लेबलम् = शेषम्.slice(0, कोलन).trim().toUpperCase();
      शेषम् = शेषम्.slice(कोलन + 1).trim();
    }

    if (!शेषम्) return { लेबलम्, निर्देशः: null, भागाः: [] };

    const प्रथम_अवकाशः = शेषम्.search(/\s/);
    let निर्देशः = '';
    let तर्क_पाठः = '';
    if (प्रथम_अवकाशः === -1) {
      निर्देशः = शेषम्.toUpperCase();
    } else {
      निर्देशः = शेषम्.slice(0, प्रथम_अवकाशः).toUpperCase();
      तर्क_पाठः = शेषम्.slice(प्रथम_अवकाशः + 1).trim();
    }

    const भागाः = तर्क_पाठः
      ? तर्क_पाठः.split(',').map((अंशः) => अंशः.trim()).filter((अंशः) => अंशः.length > 0)
      : [];

    return { लेबलम्, निर्देशः, भागाः };
  }

  static निर्देश_दीर्घता(निर्देशः, भागाः) {
    if (!निर्देशः || निर्देशः === 'ORG' || निर्देशः === 'EQU') return 0;
    if (निर्देशः === 'DB') return Math.max(1, भागाः.length);
    if (निर्देशः === 'DW') return Math.max(2, भागाः.length * 2);
    if (निर्देशः === 'DS') return this.संख्या_विश्लेषणम्(भागाः[0] || '0');

    const त्रय_बाइट = new Set([
      'LXI', 'LDA', 'STA', 'LHLD', 'SHLD',
      'JMP', 'JZ', 'JNZ', 'JC', 'JNC', 'JP', 'JM', 'JPE', 'JPO',
      'CALL', 'CZ', 'CNZ', 'CC', 'CNC', 'CP', 'CM', 'CPE', 'CPO'
    ]);
    const द्वय_बाइट = new Set([
      'MVI', 'ADI', 'ACI', 'SUI', 'SBI', 'ANI', 'XRI', 'ORI', 'CPI', 'IN', 'OUT'
    ]);

    if (त्रय_बाइट.has(निर्देशः)) return 3;
    if (द्वय_बाइट.has(निर्देशः)) return 2;
    return 1;
  }

  static संयोजनम्(संहिता) {
    const पंक्तयः = संहिता.split(/\r?\n/);
    const प्रतीकानि = {};
    const पार्स_सूची = [];
    let वर्तमान_पता = 0x0800;
    let आरम्भ_पता = null;

    // Pass 1: Collect symbols & addresses
    for (let क्रमाङ्कः = 0; क्रमाङ्कः < पंक्तयः.length; क्रमाङ्कः++) {
      const विश्लेषणम् = this.पंक्ति_विभाजनम्(पंक्तयः[क्रमाङ्कः]);
      if (!विश्लेषणम्.लेबलम् && !विश्लेषणम्.निर्देशः) continue;

      if (विश्लेषणम्.निर्देशः === 'ORG') {
        if (विश्लेषणम्.भागाः.length !== 1) {
          throw new Error(`Line ${क्रमाङ्कः + 1}: ORG expects 1 address argument`);
        }
        वर्तमान_पता = this.संख्या_विश्लेषणम्(विश्लेषणम्.भागाः[0], प्रतीकानि) & 0xFFFF;
        if (आरम्भ_पता === null) आरम्भ_पता = वर्तमान_पता;
        if (विश्लेषणम्.लेबलम्) प्रतीकानि[विश्लेषणम्.लेबलम्] = वर्तमान_पता;
        continue;
      }

      if (विश्लेषणम्.निर्देशः === 'EQU') {
        if (!विश्लेषणम्.लेबलम् || विश्लेषणम्.भागाः.length !== 1) {
          throw new Error(`Line ${क्रमाङ्कः + 1}: EQU requires a label and value`);
        }
        प्रतीकानि[विश्लेषणम्.लेबलम्] = this.संख्या_विश्लेषणम्(विश्लेषणम्.भागाः[0], प्रतीकानि) & 0xFFFF;
        continue;
      }

      if (आरम्भ_पता === null) आरम्भ_पता = वर्तमान_पता;
      if (विश्लेषणम्.लेबलम्) {
        प्रतीकानि[विश्लेषणम्.लेबलम्] = वर्तमान_पता;
      }

      if (विश्लेषणम्.निर्देशः) {
        const दीर्घता = this.निर्देश_दीर्घता(विश्लेषणम्.निर्देशः, विश्लेषणम्.भागाः);
        पार्स_सूची.push({
          क्रमाङ्कः: क्रमाङ्कः + 1,
          पता: वर्तमान_पता,
          निर्देशः: विश्लेषणम्.निर्देशः,
          भागाः: विश्लेषणम्.भागाः
        });
        वर्तमान_पता = (वर्तमान_पता + दीर्घता) & 0xFFFF;
      }
    }

    if (आरम्भ_पता === null) आरम्भ_पता = 0x0800;

    // Pass 2: Emit opcodes & operands
    const बाइट_सूची = [];
    for (const पदम् of पार्स_सूची) {
      const उत्सर्गः = this.निर्देश_कूटनम्(पदम्.निर्देशः, पदम्.भागाः, प्रतीकानि, पदम्.क्रमाङ्कः);
      बाइट_सूची.push({ पता: पदम्.पता, बाइटः: उत्सर्गः });
    }

    return { आरम्भ_पता, बाइट_सूची, प्रतीकानि };
  }

  static निर्देश_कूटनम्(निर्देशः, भागाः, प्रतीकानि, पंक्ति_क्रमाङ्कः) {
    const त्रुटि = (सन्देशः) => {
      throw new Error(`Line ${पंक्ति_क्रमाङ्कः}: ${सन्देशः}`);
    };
    const एकल_पञ्जिका = (नाम) => {
      const बृहत् = (नाम || '').toUpperCase();
      if (!Object.prototype.hasOwnProperty.call(पञ्जिका_सङ्केतः, बृहत्)) {
        त्रुटि(`Invalid register '${नाम}'`);
      }
      return पञ्जिका_सङ्केतः[बृहत्];
    };
    const द्वय_बाइट = (मानम्) => [मानम् & 0xFF, (मानम् >> 8) & 0xFF];

    const एकल_कूटानि = {
      NOP: 0x00, HLT: 0x76, XCHG: 0xEB, RLC: 0x07, RRC: 0x0F,
      RAL: 0x17, RAR: 0x1F, DAA: 0x27, CMA: 0x2F, STC: 0x37,
      CMC: 0x3F, RET: 0xC9, PCHL: 0xE9, SPHL: 0xF9, XTHL: 0xE3,
      DI: 0xF3, EI: 0xFB, RIM: 0x20, SIM: 0x30
    };
    if (Object.prototype.hasOwnProperty.call(एकल_कूटानि, निर्देशः)) {
      return [एकल_कूटानि[निर्देशः]];
    }

    const पञ्जिका_अङ्कगणित = {
      ADD: 0x80, ADC: 0x88, SUB: 0x90, SBB: 0x98,
      ANA: 0xA0, XRA: 0xA8, ORA: 0xB0, CMP: 0xB8
    };
    if (Object.prototype.hasOwnProperty.call(पञ्जिका_अङ्कगणित, निर्देशः)) {
      if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects 1 register`);
      return [पञ्जिका_अङ्कगणित[निर्देशः] | एकल_पञ्जिका(भागाः[0])];
    }

    const तात्कालिक_अङ्कगणित = {
      ADI: 0xC6, ACI: 0xCE, SUI: 0xD6, SBI: 0xDE,
      ANI: 0xE6, XRI: 0xEE, ORI: 0xF6, CPI: 0xFE
    };
    if (Object.prototype.hasOwnProperty.call(तात्कालिक_अङ्कगणित, निर्देशः)) {
      if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects 1 immediate byte`);
      const मानम् = this.संख्या_विश्लेषणम्(भागाः[0], प्रतीकानि) & 0xFF;
      return [तात्कालिक_अङ्कगणित[निर्देशः], मानम्];
    }

    const शाखा_कूटानि = {
      JMP: 0xC3, JNZ: 0xC2, JZ: 0xCA, JNC: 0xD2, JC: 0xDA,
      JPO: 0xE2, JPE: 0xEA, JP: 0xF2, JM: 0xFA,
      CALL: 0xCD, CNZ: 0xC4, CZ: 0xCC, CNC: 0xD4, CC: 0xDC,
      CPO: 0xE4, CPE: 0xEC, CP: 0xF4, CM: 0xFC,
      LDA: 0x3A, STA: 0x32, LHLD: 0x2A, SHLD: 0x22
    };
    if (Object.prototype.hasOwnProperty.call(शाखा_कूटानि, निर्देशः)) {
      if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects 1 address`);
      const पता = this.संख्या_विश्लेषणम्(भागाः[0], प्रतीकानि) & 0xFFFF;
      return [शाखा_कूटानि[निर्देशः], ...द्वय_बाइट(पता)];
    }

    const प्रत्यावर्तन_कूटानि = {
      RNZ: 0xC0, RZ: 0xC8, RNC: 0xD0, RC: 0xD8,
      RPO: 0xE0, RPE: 0xE8, RP: 0xF0, RM: 0xF8
    };
    if (Object.prototype.hasOwnProperty.call(प्रत्यावर्तन_कूटानि, निर्देशः)) {
      return [प्रत्यावर्तन_कूटानि[निर्देशः]];
    }

    switch (निर्देशः) {
      case 'MOV': {
        if (भागाः.length !== 2) त्रुटि('MOV expects 2 registers');
        const गन्तव्यम् = एकल_पञ्जिका(भागाः[0]);
        const स्रोतः = एकल_पञ्जिका(भागाः[1]);
        if (गन्तव्यम् === 6 && स्रोतः === 6) त्रुटि('MOV M, M is invalid (use HLT)');
        return [0x40 | (गन्तव्यम् << 3) | स्रोतः];
      }
      case 'MVI': {
        if (भागाः.length !== 2) त्रुटि('MVI expects register and 8-bit immediate');
        const गन्तव्यम् = एकल_पञ्जिका(भागाः[0]);
        const मानम् = this.संख्या_विश्लेषणम्(भागाः[1], प्रतीकानि) & 0xFF;
        return [0x06 | (गन्तव्यम् << 3), मानम्];
      }
      case 'LXI': {
        if (भागाः.length !== 2) त्रुटि('LXI expects register pair and 16-bit address');
        const युगलम् = युगल_पञ्जिका[भागाः[0].toUpperCase()];
        if (युगलम् === undefined) त्रुटि(`Invalid register pair '${भागाः[0]}'`);
        const मानम् = this.संख्या_विश्लेषणम्(भागाः[1], प्रतीकानि) & 0xFFFF;
        return [0x01 | (युगलम् << 4), ...द्वय_बाइट(मानम्)];
      }
      case 'INR':
      case 'DCR': {
        if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects 1 register`);
        const आधारः = निर्देशः === 'INR' ? 0x04 : 0x05;
        return [आधारः | (एकल_पञ्जिका(भागाः[0]) << 3)];
      }
      case 'INX':
      case 'DCX':
      case 'DAD': {
        if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects 1 register pair`);
        const युगलम् = युगल_पञ्जिका[भागाः[0].toUpperCase()];
        if (युगलम् === undefined) त्रुटि(`Invalid register pair '${भागाः[0]}'`);
        const आधारः = निर्देशः === 'INX' ? 0x03 : (निर्देशः === 'DCX' ? 0x0B : 0x09);
        return [आधारः | (युगलम् << 4)];
      }
      case 'LDAX':
      case 'STAX': {
        if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects B or D`);
        const युगलम् = युगल_पञ्जिका[भागाः[0].toUpperCase()];
        if (युगलम् !== 0 && युगलम् !== 1) त्रुटि(`${निर्देशः} supports only B or D`);
        const आधारः = निर्देशः === 'LDAX' ? 0x0A : 0x02;
        return [आधारः | (युगलम् << 4)];
      }
      case 'PUSH':
      case 'POP': {
        if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects B, D, H, or PSW`);
        const युगलम् = पुश_युगल[भागाः[0].toUpperCase()];
        if (युगलम् === undefined) त्रुटि(`Invalid stack pair '${भागाः[0]}'`);
        const आधारः = निर्देशः === 'PUSH' ? 0xC5 : 0xC1;
        return [आधारः | (युगलम् << 4)];
      }
      case 'IN':
      case 'OUT': {
        if (भागाः.length !== 1) त्रुटि(`${निर्देशः} expects 8-bit port address`);
        const द्वारम् = this.संख्या_विश्लेषणम्(भागाः[0], प्रतीकानि) & 0xFF;
        return [निर्देशः === 'IN' ? 0xDB : 0xD3, द्वारम्];
      }
      case 'RST': {
        const संख्या = this.संख्या_विश्लेषणम्(भागाः[0], प्रतीकानि);
        if (संख्या < 0 || संख्या > 7) त्रुटि('RST expects 0..7');
        return [0xC7 | (संख्या << 3)];
      }
      case 'DB':
        return भागाः.map((अंशः) => this.संख्या_विश्लेषणम्(अंशः, प्रतीकानि) & 0xFF);
      case 'DW': {
        const परिणामः = [];
        for (const अंशः of भागाः) {
          परिणामः.push(...द्वय_बाइट(this.संख्या_विश्लेषणम्(अंशः, प्रतीकानि) & 0xFFFF));
        }
        return परिणामः;
      }
      case 'DS': {
        const आकारः = this.संख्या_विश्लेषणम्(भागाः[0] || '0', प्रतीकानि);
        return new Array(Math.max(0, आकारः)).fill(0);
      }
      default:
        त्रुटि(`Unsupported 8085 instruction '${निर्देशः}'`);
    }
  }
}

// ============================================================================
// Disassembler Helper (For Live Inspector & IR Badge)
// ============================================================================
function निर्देश_विसंयोजनम्(स्मृति, पता) {
  const कूटः = स्मृति[पता & 0xFFFF];
  const द1 = स्मृति[(पता + 1) & 0xFFFF];
  const द2 = स्मृति[(पता + 2) & 0xFFFF];
  const अष्ट = (मानम्) => मानम्.toString(16).toUpperCase().padStart(2, '0') + 'H';
  const षोडश = (निम्न, उच्च) => ((उच्च << 8) | निम्न).toString(16).toUpperCase().padStart(4, '0') + 'H';
  const युगल_नामानि = ['B', 'D', 'H', 'SP'];
  const पुश_नामानि = ['B', 'D', 'H', 'PSW'];
  const शर्त_नामानि = ['NZ', 'Z', 'NC', 'C', 'PO', 'PE', 'P', 'M'];
  const अङ्क_नामानि = ['ADD', 'ADC', 'SUB', 'SBB', 'ANA', 'XRA', 'ORA', 'CMP'];
  const तात्कालिक_नामानि = ['ADI', 'ACI', 'SUI', 'SBI', 'ANI', 'XRI', 'ORI', 'CPI'];

  if (कूटः === 0x00) return { दीर्घता: 1, पाठः: 'NOP' };
  if (कूटः === 0x76) return { दीर्घता: 1, पाठः: 'HLT' };
  if (कूटः >= 0x40 && कूटः <= 0x7F) {
    return { दीर्घता: 1, पाठः: `MOV ${पञ्जिका_सूची[(कूटः >> 3) & 7]}, ${पञ्जिका_सूची[कूटः & 7]}` };
  }
  if (कूटः >= 0x80 && कूटः <= 0xBF) {
    return { दीर्घता: 1, पाठः: `${अङ्क_नामानि[(कूटः >> 3) & 7]} ${पञ्जिका_सूची[कूटः & 7]}` };
  }
  if ((कूटः & 0xC7) === 0x06) {
    return { दीर्घता: 2, पाठः: `MVI ${पञ्जिका_सूची[(कूटः >> 3) & 7]}, ${अष्ट(द1)}` };
  }
  if ((कूटः & 0xC7) === 0x04) return { दीर्घता: 1, पाठः: `INR ${पञ्जिका_सूची[(कूटः >> 3) & 7]}` };
  if ((कूटः & 0xC7) === 0x05) return { दीर्घता: 1, पाठः: `DCR ${पञ्जिका_सूची[(कूटः >> 3) & 7]}` };
  if ((कूटः & 0xCF) === 0x01) return { दीर्घता: 3, पाठः: `LXI ${युगल_नामानि[(कूटः >> 4) & 3]}, ${षोडश(द1, द2)}` };
  if ((कूटः & 0xCF) === 0x03) return { दीर्घता: 1, पाठः: `INX ${युगल_नामानि[(कूटः >> 4) & 3]}` };
  if ((कूटः & 0xCF) === 0x0B) return { दीर्घता: 1, पाठः: `DCX ${युगल_नामानि[(कूटः >> 4) & 3]}` };
  if ((कूटः & 0xCF) === 0x09) return { दीर्घता: 1, पाठः: `DAD ${युगल_नामानि[(कूटः >> 4) & 3]}` };
  if ((कूटः & 0xC7) === 0xC6) return { दीर्घता: 2, पाठः: `${तात्कालिक_नामानि[(कूटः >> 3) & 7]} ${अष्ट(द1)}` };
  if ((कूटः & 0xC7) === 0xC2) return { दीर्घता: 3, पाठः: `J${शर्त_नामानि[(कूटः >> 3) & 7]} ${षोडश(द1, द2)}` };
  if ((कूटः & 0xC7) === 0xC4) return { दीर्घता: 3, पाठः: `C${शर्त_नामानि[(कूटः >> 3) & 7]} ${षोडश(द1, द2)}` };
  if ((कूटः & 0xC7) === 0xC0) return { दीर्घता: 1, पाठः: `R${शर्त_नामानि[(कूटः >> 3) & 7]}` };
  if ((कूटः & 0xC7) === 0xC7) return { दीर्घता: 1, पाठः: `RST ${(कूटः >> 3) & 7}` };

  const एकल_सारणी = {
    0x02: 'STAX B', 0x12: 'STAX D', 0x0A: 'LDAX B', 0x1A: 'LDAX D',
    0x07: 'RLC', 0x0F: 'RRC', 0x17: 'RAL', 0x1F: 'RAR',
    0x27: 'DAA', 0x2F: 'CMA', 0x37: 'STC', 0x3F: 'CMC',
    0xEB: 'XCHG', 0xC9: 'RET', 0xE9: 'PCHL', 0xF9: 'SPHL', 0xE3: 'XTHL',
    0xC5: 'PUSH B', 0xD5: 'PUSH D', 0xE5: 'PUSH H', 0xF5: 'PUSH PSW',
    0xC1: 'POP B', 0xD1: 'POP D', 0xE1: 'POP H', 0xF1: 'POP PSW',
    0xF3: 'DI', 0xFB: 'EI', 0x20: 'RIM', 0x30: 'SIM'
  };
  if (एकल_सारणी[कूटः]) return { दीर्घता: 1, पाठः: एकल_सारणी[कूटः] };

  if (कूटः === 0x32) return { दीर्घता: 3, पाठः: `STA ${षोडश(द1, द2)}` };
  if (कूटः === 0x3A) return { दीर्घता: 3, पाठः: `LDA ${षोडश(द1, द2)}` };
  if (कूटः === 0x22) return { दीर्घता: 3, पाठः: `SHLD ${षोडश(द1, द2)}` };
  if (कूटः === 0x2A) return { दीर्घता: 3, पाठः: `LHLD ${षोडश(द1, द2)}` };
  if (कूटः === 0xC3) return { दीर्घता: 3, पाठः: `JMP ${षोडश(द1, द2)}` };
  if (कूटः === 0xCD) return { दीर्घता: 3, पाठः: `CALL ${षोडश(द1, द2)}` };
  if (कूटः === 0xDB) return { दीर्घता: 2, पाठः: `IN ${अष्ट(द1)}` };
  if (कूटः === 0xD3) return { दीर्घता: 2, पाठः: `OUT ${अष्ट(द1)}` };

  return { दीर्घता: 1, पाठः: `DB ${अष्ट(कूटः)}` };
}

// ============================================================================
// Application Controller & Hardware Peripherals
// ============================================================================
const प्रक्रमकः = new अष्टशून्यपञ्चाशीति_प्रक्रमकः();
let चालन_अन्तरालम् = null;
let फ्रेम_विलम्बः = 125;
let आरम्भ_सङ्केतः = 0x0800;
let लब्ध_दिशा = 1; // 0=UP, 1=RIGHT, 2=DOWN, 3=LEFT
let फ्रेम_गणना = 0;
let उच्च_अङ्कः = 0;
let ध्वनि_सक्रियः = true;
let ध्वनि_सन्दर्भः = null;
let यादृच्छिक_बीजम् = (Date.now() & 0xFF) || 0x5A;
let पूर्व_पञ्जिकाः = {};

// 8-bit Galois LFSR RNG (Port 01H)
function अग्रिम_यादृच्छिक_बाइट() {
  const निम्न_बिट् = यादृच्छिक_बीजम् & 1;
  यादृच्छिक_बीजम् >>= 1;
  if (निम्न_बिट्) यादृच्छिक_बीजम् ^= 0xB8;
  यादृच्छिक_बीजम् = (यादृच्छिक_बीजम् ^ ((Date.now() & 0x0F) << 3)) & 0xFF;
  if (यादृच्छिक_बीजम् === 0) यादृच्छिक_बीजम् = 0xA7;
  प्रक्रमकः.निवेशद्वाराणि[0x01] = यादृच्छिक_बीजम्;
  return यादृच्छिक_बीजम्;
}

// Retro 8-bit Web Audio buzzer (Port 03H)
function ध्वनि_वादनम्(प्रकारः) {
  if (!ध्वनि_सक्रियः || typeof window === 'undefined') return;
  try {
    const ध्वनि_वर्गः = window.AudioContext || window.webkitAudioContext;
    if (!ध्वनि_वर्गः) return;
    if (!ध्वनि_सन्दर्भः) ध्वनि_सन्दर्भः = new ध्वनि_वर्गः();
    if (ध्वनि_सन्दर्भः.state === 'suspended') ध्वनि_सन्दर्भः.resume();

    const दोलकः = ध्वनि_सन्दर्भः.createOscillator();
    const प्रवर्धकः = ध्वनि_सन्दर्भः.createGain();
    दोलकः.type = 'square';
    const समयः = ध्वनि_सन्दर्भः.currentTime;

    if (प्रकारः === 1) {
      दोलकः.frequency.setValueAtTime(587.33, समयः);
      दोलकः.frequency.setValueAtTime(880, समयः + 0.055);
      प्रवर्धकः.gain.setValueAtTime(0.06, समयः);
      प्रवर्धकः.gain.exponentialRampToValueAtTime(0.001, समयः + 0.14);
      दोलकः.connect(प्रवर्धकः);
      प्रवर्धकः.connect(ध्वनि_सन्दर्भः.destination);
      दोलकः.start(समयः);
      दोलकः.stop(समयः + 0.14);
    } else if (प्रकारः === 2) {
      दोलकः.frequency.setValueAtTime(240, समयः);
      दोलकः.frequency.exponentialRampToValueAtTime(75, समयः + 0.28);
      प्रवर्धकः.gain.setValueAtTime(0.08, समयः);
      प्रवर्धकः.gain.exponentialRampToValueAtTime(0.001, समयः + 0.3);
      दोलकः.connect(प्रवर्धकः);
      प्रवर्धकः.connect(ध्वनि_सन्दर्भः.destination);
      दोलकः.start(समयः);
      दोलकः.stop(समयः + 0.3);
    }
  } catch (त्रुटिः) {
    // Ignore audio context restriction errors
  }
}

// Configure 8085 I/O Callbacks
प्रक्रमकः.निवेश_प्रतिक्रिया = (द्वारम्) => {
  if (द्वारम् === 0x00) return लब्ध_दिशा & 0x03;
  if (द्वारम् === 0x01) return अग्रिम_यादृच्छिक_बाइट();
  return प्रक्रमकः.निवेशद्वाराणि[द्वारम्];
};

प्रक्रमकः.निर्गम_प्रतिक्रिया = (द्वारम्, मानम्) => {
  if (द्वारम् === 0x02) {
    if (मानम् > उच्च_अङ्कः) {
      उच्च_अङ्कः = मानम्;
      try {
        localStorage.setItem('अष्टशून्यपञ्चाशीति_सर्प_उच्चाङ्कः', String(उच्च_अङ्कः));
      } catch (त्रुटिः) {}
    }
  } else if (द्वारम् === 0x03) {
    if (मानम् === 0x01 || मानम् === 0x02) {
      ध्वनि_वादनम्(मानम्);
    }
  } else if (द्वारम् === 0x04) {
    फ्रेम_गणना++;
  }
};

// ============================================================================
// UI Initialization & Event Listeners
// ============================================================================
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    window.पूर्वनिर्धारित_कार्यक्रम_चयनम् = पूर्वनिर्धारित_कार्यक्रम_चयनम्;
    window.गति_परिवर्तनम् = गति_परिवर्तनम्;
    window.क्रीडा_चालन_विरामः = क्रीडा_चालन_विरामः;
    window.क्रीडा_प्रारम्भः = क्रीडा_प्रारम्भः;
    window.एकल_पद_चालनम् = एकल_पद_चालनम्;
    window.एकल_फ्रेम_चालनम् = एकल_फ्रेम_चालनम्;
    window.यन्त्र_पुनःस्थापनम् = यन्त्र_पुनःस्थापनम्;
    window.ध्वनि_परिवर्तनम् = ध्वनि_परिवर्तनम्;
    window.दिशा_निवेशः = दिशा_निवेशः;
    window.विभाग_परिवर्तनम् = विभाग_परिवर्तनम्;
    window.संहिता_संयोजनम्_व_भारणम् = संहिता_संयोजनम्_व_भारणम्;
    window.संहिता_अवतरणम् = संहिता_अवतरणम्;

    try {
      const संचित_उच्चाङ्कः = parseInt(localStorage.getItem('अष्टशून्यपञ्चाशीति_सर्प_उच्चाङ्कः') || '0', 10);
      if (!isNaN(संचित_उच्चाङ्कः)) उच्च_अङ्कः = संचित_उच्चाङ्कः;
    } catch (त्रुटिः) {}

    अक्ष_निर्माणम्();
    दृश्यस्मृति_जाल_निर्माणम्();

    const लेखन_क्षेत्रम् = document.getElementById('संहिता-लेखन-क्षेत्रम्');
    const पंक्ति_स्तम्भः = document.getElementById('पंक्ति-संख्या-स्तम्भः');
    if (लेखन_क्षेत्रम्) {
      लेखन_क्षेत्रम्.addEventListener('input', पंक्ति_संख्या_अद्यतनम्);
      लेखन_क्षेत्रम्.addEventListener('scroll', () => {
        if (पंक्ति_स्तम्भः) पंक्ति_स्तम्भः.scrollTop = लेखन_क्षेत्रम्.scrollTop;
      });
      लेखन_क्षेत्रम्.addEventListener('keydown', (घटना) => {
        if (घटना.key === 'Tab') {
          घटना.preventDefault();
          const आदिः = लेखन_क्षेत्रम्.selectionStart;
          const अन्तः = लेखन_क्षेत्रम्.selectionEnd;
          लेखन_क्षेत्रम्.value = लेखन_क्षेत्रम्.value.slice(0, आदिः) + '        ' + लेखन_क्षेत्रम्.value.slice(अन्तः);
          लेखन_क्षेत्रम्.selectionStart = लेखन_क्षेत्रम्.selectionEnd = आदिः + 8;
          पंक्ति_संख्या_अद्यतनम्();
        }
      });
    }

    document.addEventListener('keydown', कीबोर्ड_नियन्त्रणम्);
    पूर्वनिर्धारित_कार्यक्रम_चयनम्();
  });
}

function अक्ष_निर्माणम्() {
  const स्तम्भः = document.getElementById('स्तम्भ-अक्षः');
  const पङ्क्तिः = document.getElementById('पङ्क्ति-अक्षः');
  if (!स्तम्भः || !पङ्क्तिः) return;

  स्तम्भः.innerHTML = '';
  पङ्क्तिः.innerHTML = '';
  for (let इ = 0; इ < 16; इ++) {
    const षोडश_अक्षरम् = इ.toString(16).toUpperCase();
    const स्तम्भ_कोष्ठः = document.createElement('span');
    स्तम्भ_कोष्ठः.textContent = षोडश_अक्षरम्;
    स्तम्भः.appendChild(स्तम्भ_कोष्ठः);

    const पङ्क्ति_कोष्ठः = document.createElement('span');
    पङ्क्ति_कोष्ठः.textContent = षोडश_अक्षरम्;
    पङ्क्तिः.appendChild(पङ्क्ति_कोष्ठः);
  }
}

function दृश्यस्मृति_जाल_निर्माणम्() {
  const जालम् = document.getElementById('दृश्यस्मृति-जालकम्');
  if (!जालम्) return;
  जालम्.innerHTML = '';
  for (let इ = 0; इ < 256; इ++) {
    const कोष्ठः = document.createElement('div');
    कोष्ठः.className = 'दृश्यस्मृति-कोष्ठकम्';
    कोष्ठः.id = `दृश्यस्मृति-${इ}`;
    कोष्ठः.textContent = '00';
    कोष्ठः.title = `VRAM 0x${(0xF000 + इ).toString(16).toUpperCase()}`;
    जालम्.appendChild(कोष्ठः);
  }
}

function पंक्ति_संख्या_अद्यतनम्() {
  const क्षेत्रम् = document.getElementById('संहिता-लेखन-क्षेत्रम्');
  const स्तम्भः = document.getElementById('पंक्ति-संख्या-स्तम्भः');
  if (!क्षेत्रम् || !स्तम्भः) return;
  const संख्या = Math.max(1, क्षेत्रम्.value.split(/\r?\n/).length);
  const सूचिका = [];
  for (let इ = 1; इ <= संख्या; इ++) सूचिका.push(इ);
  स्तम्भः.textContent = सूचिका.join('\n');
}

function विभाग_परिवर्तनम्(विभाग_नाम) {
  const विभागाः = ['संहिता', 'स्मृतिः', 'सन्दर्भः'];
  for (const नाम of विभागाः) {
    const कुञ्जी = document.getElementById(`विभाग-कुञ्जी-${नाम}`);
    const सामग्री = document.getElementById(`विभाग-${नाम}`);
    if (कुञ्जी) कुञ्जी.classList.toggle('सक्रिय-पटलः', नाम === विभाग_नाम);
    if (सामग्री) सामग्री.classList.toggle('सक्रिय-सामग्री', नाम === विभाग_नाम);
  }
  if (विभाग_नाम === 'स्मृतिः') {
    दृश्यस्मृति_तथा_विसंयोजन_अद्यतनम्();
  }
}

function कीबोर्ड_नियन्त्रणम्(घटना) {
  const सक्रिय_तत्त्वम् = document.activeElement;
  if (सक्रिय_तत्त्वम् && (सक्रिय_तत्त्वम्.tagName === 'TEXTAREA' || सक्रिय_तत्त्वम्.tagName === 'INPUT' || सक्रिय_तत्त्वम्.tagName === 'SELECT')) {
    return;
  }

  const दिशा_मानचित्रम् = {
    ArrowUp: 0, w: 0, W: 0,
    ArrowRight: 1, d: 1, D: 1,
    ArrowDown: 2, s: 2, S: 2,
    ArrowLeft: 3, a: 3, A: 3
  };

  if (Object.prototype.hasOwnProperty.call(दिशा_मानचित्रम्, घटना.key)) {
    घटना.preventDefault();
    दिशा_निवेशः(दिशा_मानचित्रम्[घटना.key]);
    if (!चालन_अन्तरालम् && !प्रक्रमकः.विरामः && फ्रेम_गणना === 0) {
      क्रीडा_प्रारम्भः();
    }
  } else if (घटना.key === ' ') {
    घटना.preventDefault();
    if (प्रक्रमकः.विरामः) {
      यन्त्र_पुनःस्थापनम्();
      क्रीडा_प्रारम्भः();
    } else {
      क्रीडा_चालन_विरामः();
    }
  }
}

function दिशा_निवेशः(दिशा) {
  लब्ध_दिशा = दिशा & 0x03;
  प्रक्रमकः.निवेशद्वाराणि[0x00] = लब्ध_दिशा;

  const कुञ्जी_सूची = ['दिशा-ऊर्ध्वम्', 'दिशा-दक्षिणम्', 'दिशा-अधः', 'दिशा-वामम्'];
  कुञ्जी_सूची.forEach((कुञ्जी_इदम्, सूचकाङ्कः) => {
    const कुञ्जी = document.getElementById(कुञ्जी_इदम्);
    if (कुञ्जी) कुञ्जी.classList.toggle('सक्रिय-दिशा', सूचकाङ्कः === लब्ध_दिशा);
  });

  const द्वार_पटलम् = document.getElementById('द्वार-०-मानम्');
  if (द्वार_पटलम्) {
    द्वार_पटलम्.textContent = `0x0${लब्ध_दिशा} (${दिशा_नामानि[लब्ध_दिशा]})`;
  }
}

function ध्वनि_परिवर्तनम्() {
  ध्वनि_सक्रियः = !ध्वनि_सक्रियः;
  const कुञ्जी = document.getElementById('ध्वनि-कुञ्जी');
  if (कुञ्जी) {
    कुञ्जी.textContent = ध्वनि_सक्रियः ? 'Audio: ON' : 'Audio: OFF';
  }
}

function गति_परिवर्तनम्() {
  const चयनम् = document.getElementById('गति-चयनम्');
  if (!चयनम्) return;
  फ्रेम_विलम्बः = parseInt(चयनम्.value, 10) || 125;
  if (चालन_अन्तरालम्) {
    clearInterval(चालन_अन्तरालम्);
    चालन_अन्तरालम् = setInterval(फ्रेम_निष्पादनम्, फ्रेम_विलम्बः);
  }
}

function पूर्वनिर्धारित_कार्यक्रम_चयनम्() {
  const चयनम् = document.getElementById('कार्यक्रम-चयनम्');
  const क्षेत्रम् = document.getElementById('संहिता-लेखन-क्षेत्रम्');
  if (!चयनम् || !क्षेत्रम्) return;

  const संहिता = पूर्वनिर्धारित_संहिताः[चयनम्.value] || पूर्वनिर्धारित_संहिताः.classic;
  क्षेत्रम्.value = संहिता;
  पंक्ति_संख्या_अद्यतनम्();
  संहिता_संयोजनम्_व_भारणम्(false);
}

function संहिता_संयोजनम्_व_भारणम्(प्रारम्भ_कुरु) {
  विराम_स्थापनम्();
  const क्षेत्रम् = document.getElementById('संहिता-लेखन-क्षेत्रम्');
  const सन्देशः = document.getElementById('संयोजक-सन्देशः');
  if (!क्षेत्रम्) return;

  try {
    const परिणामः = अष्टशून्यपञ्चाशीति_संयोजकः.संयोजनम्(क्षेत्रम्.value);
    आरम्भ_सङ्केतः = परिणामः.आरम्भ_सङ्केतः || परिणामः.आरम्भ_पता;

    प्रक्रमकः.स्मृति.fill(0);
    प्रक्रमकः.निर्गमद्वाराणि.fill(0);
    let कुल_बाइट्स = 0;
    for (const खण्डः of परिणामः.बाइट_सूची) {
      for (let इ = 0; इ < खण्डः.बाइटः.length; इ++) {
        प्रक्रमकः.स्मृति[(खण्डः.पता + इ) & 0xFFFF] = खण्डः.बाइटः[इ];
        कुल_बाइट्स++;
      }
    }

    प्रक्रमकः.पुनःस्थापनम्(आरम्भ_सङ्केतः);
    फ्रेम_गणना = 0;
    दिशा_निवेशः(1);
    पूर्व_पञ्जिकाः = {};

    // Execute boot initialization up to first VSYNC (OUT 04H) so initial snake & food appear immediately
    एकल_फ्रेम_चक्र_निष्पादनम्();

    const प्रारम्भ_संकेतः = document.getElementById('प्रारम्भ-पता-संकेतः');
    if (प्रारम्भ_संकेतः) {
      प्रारम्भ_संकेतः.textContent = `ORG 0x${आरम्भ_सङ्केतः.toString(16).toUpperCase().padStart(4, '0')}`;
    }

    if (सन्देशः) {
      सन्देशः.className = 'सन्देश-पट्टिका';
      सन्देशः.textContent = `Assembled ${कुल_बाइट्स} bytes cleanly at 0x${आरम्भ_सङ्केतः.toString(16).toUpperCase().padStart(4, '0')} (${Object.keys(परिणामः.प्रतीकानि).length} labels).`;
    }

    आच्छादन_प्रदर्शनम्(
      !प्रारम्भ_कुरु,
      '8085 Snake Ready',
      'Press Start or Spacebar to run the 8085 Snake ROM and steer with Arrow Keys or WASD.',
      '▶ Start Game'
    );
    पटल_अद्यतनम्();

    if (प्रारम्भ_कुरु) {
      क्रीडा_प्रारम्भः();
    }
  } catch (त्रुटिः) {
    if (सन्देशः) {
      सन्देशः.className = 'सन्देश-पट्टिका त्रुटि-सन्देशः';
      सन्देशः.textContent = `Assembler Error: ${त्रुटिः.message}`;
    }
  }
}

function एकल_फ्रेम_चक्र_निष्पादनम्() {
  if (प्रक्रमकः.विरामः) return;
  प्रक्रमकः.फ्रेम_सङ्केतः = false;
  let सुरक्षा_गणकः = 0;
  while (!प्रक्रमकः.विरामः && !प्रक्रमकः.फ्रेम_सङ्केतः && सुरक्षा_गणकः < 25000) {
    प्रक्रमकः.एक_पद_चालनम्();
    सुरक्षा_गणकः++;
  }
}

function फ्रेम_निष्पादनम्() {
  एकल_फ्रेम_चक्र_निष्पादनम्();
  पटल_अद्यतनम्();

  if (प्रक्रमकः.विरामः) {
    विराम_स्थापनम्();
    const अङ्कः = प्रक्रमकः.निर्गमद्वाराणि[0x02];
    आच्छादन_प्रदर्शनम्(
      true,
      'CPU Halted (HLT) — Game Over',
      `Final Score: ${अङ्कः} (0x${अङ्कः.toString(16).toUpperCase().padStart(2, '0')}) in ${प्रक्रमकः.चक्र_गणना.toLocaleString()} T-States.`,
      '↻ Play Again'
    );
  }
}

function क्रीडा_प्रारम्भः() {
  if (प्रक्रमकः.विरामः) {
    संहिता_संयोजनम्_व_भारणम्(false);
  }
  आच्छादन_प्रदर्शनम्(false);
  if (!चालन_अन्तरालम्) {
    चालन_अन्तरालम् = setInterval(फ्रेम_निष्पादनम्, फ्रेम_विलम्बः);
  }
  चालन_स्थिति_अद्यतनम्();
}

function विराम_स्थापनम्() {
  if (चालन_अन्तरालम्) {
    clearInterval(चालन_अन्तरालम्);
    चालन_अन्तरालम् = null;
  }
  चालन_स्थिति_अद्यतनम्();
}

function क्रीडा_चालन_विरामः() {
  if (चालन_अन्तरालम्) {
    विराम_स्थापनम्();
    आच्छादन_प्रदर्शनम्(true, 'Simulation Paused', 'Click Resume or press Spacebar to continue 8085 execution.', '▶ Resume');
  } else {
    क्रीडा_प्रारम्भः();
  }
}

function एकल_पद_चालनम्() {
  विराम_स्थापनम्();
  आच्छादन_प्रदर्शनम्(false);
  if (!प्रक्रमकः.विरामः) {
    प्रक्रमकः.एक_पद_चालनम्();
  }
  पटल_अद्यतनम्();
  if (प्रक्रमकः.विरामः) {
    आच्छादन_प्रदर्शनम्(true, 'CPU Halted (HLT)', `Execution halted at PC = 0x${प्रक्रमकः.पञ्जिका.PC.toString(16).toUpperCase().padStart(4, '0')}.`, '↻ Reset & Run');
  }
}

function एकल_फ्रेम_चालनम्() {
  विराम_स्थापनम्();
  आच्छादन_प्रदर्शनम्(false);
  फ्रेम_निष्पादनम्();
}

function यन्त्र_पुनःस्थापनम्() {
  संहिता_संयोजनम्_व_भारणम्(false);
}

function संहिता_अवतरणम्() {
  const क्षेत्रम् = document.getElementById('संहिता-लेखन-क्षेत्रम्');
  if (!क्षेत्रम्) return;
  const सञ्चिका = new Blob([क्षेत्रम्.value], { type: 'text/plain;charset=utf-8' });
  const कडी = document.createElement('a');
  कडी.href = URL.createObjectURL(सञ्चिका);
  कडी.download = '8085_snake.asm';
  कडी.click();
  URL.revokeObjectURL(कडी.href);
}

function आच्छादन_प्रदर्शनम्(दर्शनीयम्, शीर्षकम् = '', सन्देशः = '', कुञ्जी_पाठ्यम् = '') {
  const आच्छादनम् = document.getElementById('क्रीडा-आच्छादनम्');
  if (!आच्छादनम्) return;
  आच्छादनम्.classList.toggle('अदृश्यम्', !दर्शनीयम्);
  if (शीर्षकम्) {
    const शीर्षक_तत्त्वम् = document.getElementById('आच्छादन-शीर्षकम्');
    if (शीर्षक_तत्त्वम्) शीर्षक_तत्त्वम्.textContent = शीर्षकम्;
  }
  if (सन्देशः) {
    const सन्देश_तत्त्वम् = document.getElementById('आच्छादन-सन्देशः');
    if (सन्देश_तत्त्वम्) सन्देश_तत्त्वम्.textContent = सन्देशः;
  }
  if (कुञ्जी_पाठ्यम्) {
    const कुञ्जी_तत्त्वम् = document.getElementById('आच्छादन-कुञ्जी');
    if (कुञ्जी_तत्त्वम्) कुञ्जी_तत्त्वम्.textContent = कुञ्जी_पाठ्यम्;
  }
}

function चालन_स्थिति_अद्यतनम्() {
  const कुञ्जी = document.getElementById('चालन-कुञ्जी');
  const पात्रम् = document.getElementById('स्थिति-पात्रम्');
  const पाठ्यम् = document.getElementById('स्थिति-पाठ्यम्');

  if (कुञ्जी) {
    कुञ्जी.innerHTML = चालन_अन्तरालम् ? '&#9208; PAUSE' : '&#9654; RUN';
  }
  if (पात्रम् && पाठ्यम्) {
    पात्रम्.classList.remove('विराम-स्थितिः', 'स्थगित-स्थितिः');
    if (प्रक्रमकः.विरामः) {
      पात्रम्.classList.add('विराम-स्थितिः');
      पाठ्यम्.textContent = 'CPU: HALTED';
    } else if (चालन_अन्तरालम्) {
      पाठ्यम्.textContent = 'CPU: RUNNING';
    } else {
      पात्रम्.classList.add('स्थगित-स्थितिः');
      पाठ्यम्.textContent = 'CPU: READY';
    }
  }
}

// ============================================================================
// Canvas Rendering & Live Hardware State Sync
// ============================================================================
function पटल_अद्यतनम्() {
  कैनवास_चित्रणम्();
  पञ्जिका_अद्यतनम्();
  द्वार_अद्यतनम्();
  चालन_स्थिति_अद्यतनम्();

  const स्मृति_पटलः = document.getElementById('विभाग-स्मृतिः');
  if (स्मृति_पटलः && स्मृति_पटलः.classList.contains('सक्रिय-सामग्री')) {
    दृश्यस्मृति_तथा_विसंयोजन_अद्यतनम्();
  }
}

function कैनवास_चित्रणम्() {
  const कैनवास = document.getElementById('सर्प-पटलः');
  if (!कैनवास) return;
  const सन्दर्भः = कैनवास.getContext('2d');
  const कोष्ठ_आकारः = कैनवास.width / 16;

  सन्दर्भः.fillStyle = '#030712';
  सन्दर्भः.fillRect(0, 0, कैनवास.width, कैनवास.height);

  // Subtle LED matrix grid
  सन्दर्भः.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  सन्दर्भः.lineWidth = 1;
  for (let इ = 0; इ <= 16; इ++) {
    const स्थानम् = इ * कोष्ठ_आकारः;
    सन्दर्भः.beginPath();
    सन्दर्भः.moveTo(स्थानम्, 0);
    सन्दर्भः.lineTo(स्थानम्, कैनवास.height);
    सन्दर्भः.stroke();

    सन्दर्भः.beginPath();
    सन्दर्भः.moveTo(0, स्थानम्);
    सन्दर्भः.lineTo(कैनवास.width, स्थानम्);
    सन्दर्भः.stroke();
  }

  for (let पङ्क्तिः = 0; पङ्क्तिः < 16; पङ्क्तिः++) {
    for (let स्तम्भः = 0; स्तम्भः < 16; स्तम्भः++) {
      const मूल्यम् = प्रक्रमकः.स्मृति[0xF000 + (पङ्क्तिः << 4) + स्तम्भः];
      if (मूल्यम् === 0) continue;

      const क्ष = स्तम्भः * कोष्ठ_आकारः;
      const य = पङ्क्तिः * कोष्ठ_आकारः;
      const अन्तरम् = 3;
      const आकारः = कोष्ठ_आकारः - अन्तरम् * 2;

      if (मूल्यम् === 0x01) {
        सन्दर्भः.fillStyle = '#06b6d4';
        सन्दर्भः.shadowColor = 'rgba(6, 182, 212, 0.45)';
        सन्दर्भः.shadowBlur = 8;
        गोल_आयत_चित्रणम्(सन्दर्भः, क्ष + अन्तरम्, य + अन्तरम्, आकारः, आकारः, 6);
      } else if (मूल्यम् === 0x02) {
        सन्दर्भः.fillStyle = '#34d399';
        सन्दर्भः.shadowColor = 'rgba(52, 211, 153, 0.7)';
        सन्दर्भः.shadowBlur = 12;
        गोल_आयत_चित्रणम्(सन्दर्भः, क्ष + 2, य + 2, कोष्ठ_आकारः - 4, कोष्ठ_आकारः - 4, 7);

        // Draw directional eyes on snake head
        सन्दर्भः.shadowBlur = 0;
        सन्दर्भः.fillStyle = '#020617';
        const नेत्र_आकारः = 3.2;
        let नेत्र१ = [क्ष + कोष्ठ_आकारः * 0.65, य + कोष्ठ_आकारः * 0.3];
        let नेत्र२ = [क्ष + कोष्ठ_आकारः * 0.65, य + कोष्ठ_आकारः * 0.7];
        const दिशा = प्रक्रमकः.स्मृति[0x2002] & 0x03;
        if (दिशा === 0) {
          नेत्र१ = [क्ष + कोष्ठ_आकारः * 0.3, य + कोष्ठ_आकारः * 0.3];
          नेत्र२ = [क्ष + कोष्ठ_आकारः * 0.7, य + कोष्ठ_आकारः * 0.3];
        } else if (दिशा === 2) {
          नेत्र१ = [क्ष + कोष्ठ_आकारः * 0.3, य + कोष्ठ_आकारः * 0.7];
          नेत्र२ = [क्ष + कोष्ठ_आकारः * 0.7, य + कोष्ठ_आकारः * 0.7];
        } else if (दिशा === 3) {
          नेत्र१ = [क्ष + कोष्ठ_आकारः * 0.35, य + कोष्ठ_आकारः * 0.3];
          नेत्र२ = [क्ष + कोष्ठ_आकारः * 0.35, य + कोष्ठ_आकारः * 0.7];
        }
        सन्दर्भः.beginPath();
        सन्दर्भः.arc(नेत्र१[0], नेत्र१[1], नेत्र_आकारः, 0, Math.PI * 2);
        सन्दर्भः.arc(नेत्र२[0], नेत्र२[1], नेत्र_आकारः, 0, Math.PI * 2);
        सन्दर्भः.fill();
      } else if (मूल्यम् === 0x03) {
        सन्दर्भः.fillStyle = '#f43f5e';
        सन्दर्भः.shadowColor = 'rgba(244, 63, 94, 0.8)';
        सन्दर्भः.shadowBlur = 12;
        सन्दर्भः.beginPath();
        सन्दर्भः.arc(क्ष + कोष्ठ_आकारः / 2, य + कोष्ठ_आकारः / 2, कोष्ठ_आकारः * 0.34, 0, Math.PI * 2);
        सन्दर्भः.fill();
      } else if (मूल्यम् === 0x04) {
        सन्दर्भः.fillStyle = '#f59e0b';
        सन्दर्भः.shadowColor = 'rgba(245, 158, 11, 0.45)';
        सन्दर्भः.shadowBlur = 6;
        गोल_आयत_चित्रणम्(सन्दर्भः, क्ष + 2, य + 2, कोष्ठ_आकारः - 4, कोष्ठ_आकारः - 4, 4);
      } else {
        सन्दर्भः.fillStyle = '#818cf8';
        सन्दर्भः.shadowBlur = 0;
        गोल_आयत_चित्रणम्(सन्दर्भः, क्ष + अन्तरम्, य + अन्तरम्, आकारः, आकारः, 4);
      }
      सन्दर्भः.shadowBlur = 0;
    }
  }
}

function गोल_आयत_चित्रणम्(सन्दर्भः, क्ष, य, विस्तारः, उच्चता, त्रिज्या) {
  सन्दर्भः.beginPath();
  सन्दर्भः.moveTo(क्ष + त्रिज्या, य);
  सन्दर्भः.lineTo(क्ष + विस्तारः - त्रिज्या, य);
  सन्दर्भः.quadraticCurveTo(क्ष + विस्तारः, य, क्ष + विस्तारः, य + त्रिज्या);
  सन्दर्भः.lineTo(क्ष + विस्तारः, य + उच्चता - त्रिज्या);
  सन्दर्भः.quadraticCurveTo(क्ष + विस्तारः, य + उच्चता, क्ष + विस्तारः - त्रिज्या, य + उच्चता);
  सन्दर्भः.lineTo(क्ष + त्रिज्या, य + उच्चता);
  सन्दर्भः.quadraticCurveTo(क्ष, य + उच्चता, क्ष, य + उच्चता - त्रिज्या);
  सन्दर्भः.lineTo(क्ष, य + त्रिज्या);
  सन्दर्भः.quadraticCurveTo(क्ष, य, क्ष + त्रिज्या, य);
  सन्दर्भः.closePath();
  सन्दर्भः.fill();
}

function पञ्जिका_अद्यतनम्() {
  const मानचित्रम् = [
    ['A', 'पञ्जिका-अ', 2],
    ['B', 'पञ्जिका-ब', 2],
    ['C', 'पञ्जिका-च', 2],
    ['D', 'पञ्जिका-द', 2],
    ['E', 'पञ्जिका-इ', 2],
    ['H', 'पञ्जिका-ह', 2],
    ['L', 'पञ्जिका-ल', 2],
    ['PC', 'पञ्जिका-गणकः', 4],
    ['SP', 'पञ्जिका-स्तूपः', 4]
  ];

  for (const [कुञ्जी, तत्व_इदम्, पद_संख्या] of मानचित्रम्) {
    const मानम् = प्रक्रमकः.पञ्जिका[कुञ्जी];
    const तत्वम् = document.getElementById(तत्व_इदम्);
    if (तत्वम्) {
      तत्वम्.textContent = '0x' + मानम्.toString(16).toUpperCase().padStart(पद_संख्या, '0');
      const कोष्ठकम् = तत्वम्.parentElement;
      if (कोष्ठकम्) {
        कोष्ठकम्.classList.toggle('परिवर्तित-मानम्', पूर्व_पञ्जिकाः[कुञ्जी] !== undefined && पूर्व_पञ्जिकाः[कुञ्जी] !== मानम्);
      }
    }
    पूर्व_पञ्जिकाः[कुञ्जी] = मानम्;
  }

  const ध्वजा_मानचित्रम् = [
    ['S', 'ध्वजा-चिह्नम्'],
    ['Z', 'ध्वजा-शून्यम्'],
    ['AC', 'ध्वजा-सहायकम्'],
    ['P', 'ध्वजा-समता'],
    ['CY', 'ध्वजा-हासिलः']
  ];
  for (const [ध्वजा, तत्व_इदम्] of ध्वजा_मानचित्रम्) {
    const मानम् = प्रक्रमकः.ध्वजाः[ध्वजा];
    const तत्वम् = document.getElementById(तत्व_इदम्);
    if (तत्वम्) {
      तत्वम्.textContent = String(मानम्);
      तत्वम्.classList.toggle('सक्रिय-ध्वजा', मानम् === 1);
    }
  }

  const निर्देश_संकेतः = document.getElementById('वर्तमान-निर्देश-संकेतः');
  if (निर्देश_संकेतः) {
    const कूटः = प्रक्रमकः.स्मृति[प्रक्रमकः.पञ्जिका.PC];
    const विश्लेषणम् = निर्देश_विसंयोजनम्(प्रक्रमकः.स्मृति, प्रक्रमकः.पञ्जिका.PC);
    निर्देश_संकेतः.textContent = `Next: 0x${कूटः.toString(16).toUpperCase().padStart(2, '0')} [${विश्लेषणम्.पाठः}]`;
  }
}

function द्वार_अद्यतनम्() {
  const अङ्कः = प्रक्रमकः.निर्गमद्वाराणि[0x02];
  const अङ्क_तत्वम् = document.getElementById('अङ्क-मानम्');
  const उच्च_तत्वम् = document.getElementById('उच्च-अङ्क-मानम्');
  const दीर्घता_तत्वम् = document.getElementById('दीर्घता-मानम्');
  const चक्र_तत्वम् = document.getElementById('चक्र-गणना-मानम्');

  if (अङ्क_तत्वम्) अङ्क_तत्वम्.textContent = String(अङ्कः).padStart(2, '0');
  if (उच्च_तत्वम्) उच्च_तत्वम्.textContent = String(उच्च_अङ्कः).padStart(2, '0');

  const शीर्ष_सूची = प्रक्रमकः.स्मृति[0x2000];
  const पुच्छ_सूची = प्रक्रमकः.स्मृति[0x2001];
  const दीर्घता = ((शीर्ष_सूची - पुच्छ_सूची + 256) & 0xFF) + 1;
  if (दीर्घता_तत्वम्) दीर्घता_तत्वम्.textContent = String(दीर्घता).padStart(2, '0');
  if (चक्र_तत्वम्) चक्र_तत्वम्.textContent = प्रक्रमकः.चक्र_गणना.toLocaleString();

  const द्वार_१ = document.getElementById('द्वार-१-मानम्');
  const द्वार_२ = document.getElementById('द्वार-२-मानम्');
  const द्वार_३ = document.getElementById('द्वार-३-मानम्');
  const द्वार_४ = document.getElementById('द्वार-४-मानम्');

  if (द्वार_१) द्वार_१.textContent = `0x${प्रक्रमकः.निवेशद्वाराणि[0x01].toString(16).toUpperCase().padStart(2, '0')}`;
  if (द्वार_२) द्वार_२.textContent = `0x${अङ्कः.toString(16).toUpperCase().padStart(2, '0')} (${अङ्कः})`;
  if (द्वार_३) {
    const स्थितिः = प्रक्रमकः.निर्गमद्वाराणि[0x03];
    const विवरणम् = स्थितिः === 1 ? 'EAT' : (स्थितिः === 2 ? 'CRASH' : 'OK');
    द्वार_३.textContent = `0x${स्थितिः.toString(16).toUpperCase().padStart(2, '0')} (${विवरणम्})`;
  }
  if (द्वार_४) द्वार_४.textContent = `${फ्रेम_गणना} frames`;
}

function दृश्यस्मृति_तथा_विसंयोजन_अद्यतनम्() {
  for (let इ = 0; इ < 256; इ++) {
    const कोष्ठः = document.getElementById(`दृश्यस्मृति-${इ}`);
    if (!कोष्ठः) continue;
    const मानम् = प्रक्रमकः.स्मृति[0xF000 + इ];
    कोष्ठः.textContent = मानम्.toString(16).toUpperCase().padStart(2, '0');
    कोष्ठः.className = 'दृश्यस्मृति-कोष्ठकम्';
    if (मानम् === 1) कोष्ठः.classList.add('कोष्ठ-शरीरम्');
    else if (मानम् === 2) कोष्ठः.classList.add('कोष्ठ-शीर्षम्');
    else if (मानम् === 3) कोष्ठः.classList.add('कोष्ठ-आहारः');
    else if (मानम् === 4) कोष्ठः.classList.add('कोष्ठ-भित्तिः');
  }

  const सूची = document.getElementById('विसंयोजन-सूची');
  if (!सूची) return;
  सूची.innerHTML = '';

  let पता = प्रक्रमकः.पञ्जिका.PC;
  for (let इ = 0; इ < 18; इ++) {
    const विश्लेषणम् = निर्देश_विसंयोजनम्(प्रक्रमकः.स्मृति, पता);
    const पङ्क्तिः = document.createElement('div');
    पङ्क्तिः.className = 'विसंयोजन-पङ्क्तिः' + (इ === 0 ? ' सक्रिय-निर्देशः' : '');

    const बाइट_पाठः = [];
    for (let ज = 0; ज < विश्लेषणम्.दीर्घता; ज++) {
      बाइट_पाठः.push(प्रक्रमकः.स्मृति[(पता + ज) & 0xFFFF].toString(16).toUpperCase().padStart(2, '0'));
    }

    पङ्क्तिः.innerHTML = `
      <span class="विसंयोजन-पता">0x${पता.toString(16).toUpperCase().padStart(4, '0')}</span>
      <span class="विसंयोजन-कूटः">${बाइट_पाठः.join(' ')}</span>
      <span>${विश्लेषणम्.पाठः}</span>
    `;
    सूची.appendChild(पङ्क्तिः);
    पता = (पता + विश्लेषणम्.दीर्घता) & 0xFFFF;
  }
}

// Optional Node.js export for automated verification
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    अष्टशून्यपञ्चाशीति_प्रक्रमकः,
    अष्टशून्यपञ्चाशीति_संयोजकः,
    निर्देश_विसंयोजनम्,
    पूर्वनिर्धारित_संहिताः
  };
}
