#!/usr/bin/env python3
"""
ARI Sözlük — 440 MB+ Büyük JSON Bölücü ve GZIP Sıkıştırıcı (2254.06.05_20.15.00)
Kullanım:
  python ari_sozluk_bolucu.py buyuk_sozluk.json tr 10
Çıktı:
  dict/tr_parca_01.jsonl.gz, dict/tr_parca_02.jsonl.gz ... (~10 MB altı parçalar)
  dict/dict_manifest.json (GitHub reposuna doğrudan yüklemeye hazır!)
"""
import os, sys, json, gzip

def extract_objects_streaming(filepath, chunk_size=4 * 1024 * 1024):
    depth = 0; in_str = False; esc = False; buf = []
    with open(filepath, 'r', encoding='utf-8', errors='replace') as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk: break
            for ch in chunk:
                if depth == 0:
                    if ch == '{': depth = 1; in_str = False; esc = False; buf = ['{']
                    continue
                buf.append(ch)
                if in_str:
                    if esc: esc = False
                    elif ch == '\\': esc = True
                    elif ch == '"': in_str = False
                else:
                    if ch == '"': in_str = True
                    elif ch == '{': depth += 1
                    elif ch == '}':
                        depth -= 1
                        if depth == 0:
                            raw = ''.join(buf); buf = []
                            try: yield json.loads(raw)
                            except Exception: pass

def main():
    if len(sys.argv) < 2:
        print("Kullanım: python ari_sozluk_bolucu.py <buyuk_dosya.json> [dil_kodu=tr] [hedef_mb=10]")
        sys.exit(1)
    src = sys.argv[1]
    lang = sys.argv[2] if len(sys.argv) > 2 else 'tr'
    max_mb = float(sys.argv[3]) if len(sys.argv) > 3 else 10.0
    max_raw_bytes = int(max_mb * 1024 * 1024 * 4)

    os.makedirs('dict', exist_ok=True)
    parts = []; part_no = 1; cur_raw = 0; cur_cnt = 0; total_cnt = 0
    out_name = f"{lang}_parca_{part_no:02d}.jsonl.gz"
    out_path = os.path.join('dict', out_name)
    gz = gzip.open(out_path, 'wt', encoding='utf-8', compresslevel=9)

    for obj in extract_objects_streaming(src):
        if not isinstance(obj, dict): continue
        w = obj.get('tr') or obj.get('kelime') or obj.get('word') or obj.get('head') or obj.get('madde') or ''
        tc = obj.get('tt_c') or obj.get('kiril') or obj.get('tt') or obj.get('karsilik') or ''
        if not str(w).strip() and not str(tc).strip(): continue
        rec = {
            'lang': obj.get('lang') or lang,
            'tr': str(w or tc).strip(),
            'tt_c': str(tc).strip(),
            'tt_l': str(obj.get('tt_l') or obj.get('latin') or '').strip(),
            'meaning': str(obj.get('meaning') or obj.get('anlam') or obj.get('desc') or '').strip()
        }
        line = json.dumps(rec, ensure_ascii=False, separators=(',', ':')) + '\n'
        gz.write(line); cur_raw += len(line.encode('utf-8')); cur_cnt += 1; total_cnt += 1
        if cur_raw >= max_raw_bytes:
            gz.close(); sz = os.path.getsize(out_path)
            parts.append({'file': out_name, 'lang': lang, 'count': cur_cnt, 'bytes': sz})
            print(f"  + {out_name} -> {cur_cnt:,} kelime ({sz/1048576:.2f} MB)")
            part_no += 1; cur_raw = 0; cur_cnt = 0
            out_name = f"{lang}_parca_{part_no:02d}.jsonl.gz"
            out_path = os.path.join('dict', out_name)
            gz = gzip.open(out_path, 'wt', encoding='utf-8', compresslevel=9)

    gz.close()
    if cur_cnt > 0:
        sz = os.path.getsize(out_path)
        parts.append({'file': out_name, 'lang': lang, 'count': cur_cnt, 'bytes': sz})
        print(f"  + {out_name} -> {cur_cnt:,} kelime ({sz/1048576:.2f} MB)")
    else:
        try: os.remove(out_path)
        except Exception: pass

    man = {'version': '2254.06.05_20.15.00', 'lang': lang, 'total': total_cnt, 'parts': parts}
    with open(os.path.join('dict', 'dict_manifest.json'), 'w', encoding='utf-8') as mf:
        json.dump(man, mf, ensure_ascii=False, indent=2)
    print(f"\nTAMAMLANDI: Toplam {total_cnt:,} kelime {len(parts)} parçaya bölündü -> dict/dict_manifest.json")

if __name__ == '__main__':
    main()
