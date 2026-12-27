-- Videoplayer fuer den TI-Nspire (gemeinsam fuer video2tns.py und das Artifact index.html).
-- Davor erzeugt der Konverter:  platform.apiLevel = '2.2'  und
--   V = { {W=..., H=..., S=zoom, FPS=..., PAL={farbwerte}, F={[==[bild1]==], ...}}, ... }
-- Tasten: Pfeil runter = naechstes Video, Pfeil hoch = voriges, Enter = Pause, Esc = von vorne.
local DEC = {}
do local k = 0; for c = 35, 102 do if c ~= 93 then DEC[c] = k; k = k + 1 end end end
local function u32(n) return string.char(n % 256, math.floor(n / 256) % 256, math.floor(n / 65536) % 256, 0) end
local vi, v, col, HDR, px, n, img = 1, nil, nil, nil, nil, 0, nil
local playing, info = true, 0

local function reset()
  for i = 1, v.W * v.H do px[i] = col[0] end
  n = 0
end

local function decode(s)
  local p, i, L, last = 1, 1, #s, col[0]
  local byte = string.byte
  while i <= L do
    local c = DEC[byte(s, i)]
    if c < 64 then last = col[c]; px[p] = last; p = p + 1; i = i + 1
    elseif c == 64 then p = p + DEC[byte(s, i + 1)] + 1; i = i + 2
    elseif c == 65 then p = p + DEC[byte(s, i + 1)] * 64 + DEC[byte(s, i + 2)] + 1; i = i + 3
    else
      local e = p + DEC[byte(s, i + 1)] + 1
      for q = p, e do px[q] = last end
      p = e + 1; i = i + 2
    end
  end
end

local function step()
  n = n + 1
  if n > #v.F then reset(); n = 1 end
  decode(v.F[n])
  img = image.new(HDR .. table.concat(px))
  if v.S > 1 then img = img:copy(v.W * v.S, v.H * v.S) end
  if info > 0 then info = info - 1 end
end

local function load(i)
  vi = (i - 1) % #V + 1
  v = V[vi]
  col = {}
  for k = 1, #v.PAL do col[k - 1] = string.char(v.PAL[k] % 256, math.floor(v.PAL[k] / 256)) end
  HDR = u32(v.W) .. u32(v.H) .. string.char(0, 0, 0, 0) .. u32(v.W * 2) .. string.char(16, 0, 1, 0)
  px = {}
  reset()
  info = v.FPS * 2                                   -- "2 / 5" zwei Sekunden lang zeigen
  playing = true
  step()
  timer.stop()
  timer.start(1 / v.FPS)
end

function on.paint(gc)
  local ww, wh = platform.window:width(), platform.window:height()
  gc:setColorRGB(0, 0, 0)
  gc:fillRect(0, 0, ww, wh)
  if img then gc:drawImage(img, math.floor((ww - v.W * v.S) / 2), math.floor((wh - v.H * v.S) / 2)) end
  gc:setColorRGB(255, 255, 255)
  if not playing then
    gc:drawString("Pause  (enter = weiter)", 4, 2, "top")
  elseif info > 0 and #V > 1 then
    gc:drawString(vi .. " / " .. #V .. "   (Pfeil hoch/runter)", 4, 2, "top")
  end
end

function on.timer()
  if playing then step(); platform.window:invalidate() end
end

function on.arrowKey(key)
  if key == "down" then load(vi + 1) elseif key == "up" then load(vi - 1) else return end
  platform.window:invalidate()
end

function on.activate() timer.start(1 / v.FPS) end
function on.enterKey() playing = not playing; platform.window:invalidate() end
function on.escapeKey() reset(); step(); playing = true; platform.window:invalidate() end

load(1)
