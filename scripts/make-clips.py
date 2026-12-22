"""Edit the rover clips: steady the camera, crop, grade, and leave out the sound.

    pip install opencv-python-headless numpy pillow      (and ffmpeg)
    python scripts/make-clips.py FOLDER_WITH_THE_ORIGINALS [name ...]

Writes public/work/<name>.mp4 and its poster, <name>.webp. The originals are not
in the repo: they have sound and show people. A clip may show no one's face, and
these three show no one at all.

To steady the camera, every frame is lined up with the one before it by the
pattern of the carpet. Each frame is then redrawn from where the camera would be
if its path were smooth. Where the rover only waits, a cut leaves the wait out,
and the smooth path hides the cut.
"""

import argparse
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "work"
SIZE = (960, 720)
FPS = 30
FADE = 3  # frames that overlap at a cut
AMBER = (32, 176, 255)  # blue, green, red
AXIS = 5  # degrees from the way to the sensor light to the way the rover points

# source: the end of the original's file name. spans: the seconds to keep.
# crop: left, top and width of the 4:3 frame, as shares of the original frame.
# smooth: seconds of camera path to average. poster: which second to show.
# slow: from, to and how many times slower. The picture moves in by zoom there, and
# two lines show the heading: white for now, amber for where the turn first ended.
CLIPS = {
    "rover-edge": dict(source="1000005815.mp4", spans=[(66.6, 70.3), (77.5, 80.6), (84.2, 88.4)], crop=(0.07, 0.3, 0.86), smooth=0.9, poster=3.3),
    "rover-turn": dict(source="1000005815.mp4", spans=[(84.6, 90.4)], crop=(0.05, 0.27, 0.9), smooth=0.9, poster=7.2, slow=(3.1, 5.0, 3), zoom=1.5),
    "rover-first": dict(source="1000005905.mp4", spans=[(18.6, 24.7)], crop=(0.09, 0.29, 0.85), smooth=0.8, poster=4.6),
    "rover-rocks": dict(source="1000005807.mp4", spans=[(3.7, 6.9)], crop=(0.31, 0.17, 0.67), smooth=0.8, poster=1.5),
}


def read(path, spans):
    """The frames to keep, and the numbers of those that follow a cut."""
    video = cv2.VideoCapture(str(path))
    frames, cuts = [], []
    for start, end in spans:
        video.set(cv2.CAP_PROP_POS_MSEC, start * 1000)
        if frames:
            cuts.append(len(frames))
        while video.get(cv2.CAP_PROP_POS_MSEC) < end * 1000:
            ok, frame = video.read()
            if not ok:
                break
            frames.append(frame)
    return frames, cuts


def match_far(a, b):
    sift = cv2.SIFT_create(4000)
    (ka, da), (kb, db) = (sift.detectAndCompute(f, None) for f in (a, b))
    pairs = cv2.BFMatcher().knnMatch(da, db, k=2)
    good = [m for m, n in pairs if m.distance < 0.75 * n.distance]
    return np.float32([ka[m.queryIdx].pt for m in good]), np.float32([kb[m.trainIdx].pt for m in good])


def match_near(a, b):
    spots = cv2.goodFeaturesToTrack(a, 1500, 0.005, 8)
    moved, found, _ = cv2.calcOpticalFlowPyrLK(a, b, spots, None, winSize=(25, 25), maxLevel=4)
    found = found.ravel() == 1
    return spots[found].reshape(-1, 2), moved[found].reshape(-1, 2)


def camera_path(frames, cuts):
    """For every frame, the transform from it to the first frame."""
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    path = [np.eye(3)]
    for i in range(1, len(gray)):
        now, before = (match_far if i in cuts else match_near)(gray[i], gray[i - 1])
        step, _ = cv2.findHomography(now, before, cv2.USAC_MAGSAC, 1.0, maxIters=5000)
        path.append(path[-1] @ step)
    return path


def smooth_views(path, corners, seconds):
    """The corners of the picture to draw, in each frame, on the smooth path."""
    reach = int(seconds * FPS * 2.5)
    views = []
    for i, here in enumerate(path):
        back = np.linalg.inv(here)
        total, weight = np.zeros((4, 2)), 0
        for j in range(i - reach, i + reach + 1):
            w = np.exp(-0.5 * ((j - i) / (seconds * FPS)) ** 2)
            there = path[min(max(j, 0), len(path) - 1)]
            total += w * cv2.perspectiveTransform(corners[None], back @ there)[0]
            weight += w
        views.append(total / weight)
    return views


def grade(frame):
    """Deeper shadows, a neutral gray floor, and darker corners."""
    x = frame.astype(np.float32) / 255
    x = np.clip(x * 0.98 - 0.02, 0, 1)
    x = 0.45 * x + 0.55 * (x * x * (3 - 2 * x)) ** 1.08
    luma = x @ np.float32([0.114, 0.587, 0.299])
    # Keep real colors, and take the green and purple cast out of the gray carpet.
    color = x - luma[..., None]
    x = luma[..., None] + color * (0.35 + 0.75 * np.clip(np.abs(color).max(axis=2) * 13 - 0.4, 0, 1))[..., None]
    h, w = luma.shape
    y, z = np.mgrid[-1 : 1 : h * 1j, -1 : 1 : w * 1j]
    x *= (1 - 0.2 * np.clip((y * y + z * z) / 2, 0, 1) ** 1.2)[..., None].astype(np.float32)
    return np.clip(x * 255 + 0.5, 0, 255).astype(np.uint8)


def headings(frames):
    """The middle of the computer, and the way from it to the blue sensor light."""
    found = []
    for frame in frames:
        h, s, v = cv2.split(cv2.cvtColor(frame, cv2.COLOR_BGR2HSV))
        blue = ((h > 112) & (h < 135) & (s > 110) & (v > 150)).astype(np.uint8)
        white = ((v > 185) & (s < 25)).astype(np.uint8)
        white = cv2.morphologyEx(white, cv2.MORPH_CLOSE, np.ones((9, 9)))
        white = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((13, 13)))
        spots = []
        for part in white, blue:
            _, _, stats, middles = cv2.connectedComponentsWithStats(cv2.dilate(part, np.ones((5, 5))))
            spots.append(middles[1 + np.argmax(stats[1:, 4])] if len(stats) > 1 else (np.nan, np.nan))
        (x, y), (u, w) = spots
        found.append((x, y, np.arctan2(w - y, u - x)))
    found = np.array(found)
    for column in found.T:
        ok = np.isfinite(column)
        column[:] = np.interp(np.arange(len(column)), np.flatnonzero(ok), column[ok])
    found[:, 2] = np.unwrap(found[:, 2])
    wide = np.pad(found, ((4, 4), (0, 0)), mode="edge")  # the light flickers
    return np.array([np.median(wide[i : i + 9], axis=0) for i in range(len(found))])


def moved(first, frames, middle):
    """How the computer's flat top moved from one frame to each of the others."""
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in (first, *frames)]
    mask = cv2.circle(np.zeros_like(gray[0]), tuple(int(v) for v in middle), 95, 255, -1)
    spots = cv2.goodFeaturesToTrack(gray[0], 300, 0.01, 5, mask=mask)
    steps = []
    for frame in gray[1:]:
        there, found, _ = cv2.calcOpticalFlowPyrLK(gray[0], frame, spots, None, winSize=(31, 31), maxLevel=4)
        ok = found.ravel() == 1
        step, _ = cv2.estimateAffinePartial2D(spots[ok], there[ok], method=cv2.RANSAC, ransacReprojThreshold=1.5)
        steps.append((np.arctan2(step[1, 0], step[0, 0]), *(step[:, :2] @ middle + step[:, 2] - middle)))
    steps = np.pad(np.array(steps), ((3, 3), (0, 0)), mode="edge")
    return np.array([steps[i : i + 7].mean(axis=0) for i in range(len(frames))])


def between(a, b, share):
    """A frame part of the way from a to b, by moving each pixel along."""
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in (a, b)]
    there = flow.calc(*gray, None)
    y, x = np.mgrid[0 : a.shape[0], 0 : a.shape[1]].astype(np.float32)
    one = cv2.remap(a, x - share * there[..., 0], y - share * there[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    two = cv2.remap(b, x + (1 - share) * there[..., 0], y + (1 - share) * there[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(one, 1 - share, two, share, 0)


def slow_down(film, start, end, times, zoom):
    """Slow part of the clip, move in on the rover, and draw where it points."""
    a, b = round(start * FPS), round(end * FPS)
    at = headings(film)
    far = a + int(np.argmin(at[a:b, 2]))  # the turn ends here, before it is put right
    middle = at[far, :2]
    steps = np.vstack([np.zeros((far + 1, 3)), moved(film[far], film[far + 1 :], middle)])
    print(f"  the rover goes back {np.degrees(steps[b, 0]):.1f} degrees in the picture")
    ahead = at[far, 2] - np.radians(AXIS)
    aim = middle + 150 * np.array([np.cos(ahead), np.sin(ahead)])

    ease = lambda v: (lambda c: c * c * (3 - 2 * c))(np.clip(v, 0, 1))
    times = [*range(a), *(a + np.arange((b - a) * times) / times), *range(b, len(film))]
    out = []
    for n, t in enumerate(times):
        i, share = int(t), float(t - int(t))
        frame = between(film[i], film[i + 1], share) if share else film[i].copy()
        turn, dx, dy = steps[i] * (1 - share) + steps[min(i + 1, len(steps) - 1)] * share
        close = ease((n - a + 24) / 44) * ease((len(times) - n) / 26)
        lit = ease((t - far) / 5) * ease((len(times) - n - 4) / 16)
        scale = 1 + (zoom - 1) * close
        half = np.array(SIZE) / 2
        look = half + (np.clip(aim, half / scale, np.array(SIZE) - half / scale) - half) * close
        move = np.float64([[scale, 0, half[0] - scale * look[0]], [0, scale, half[1] - scale * look[1]]])
        frame = cv2.warpAffine(frame, move, SIZE, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        out.append((frame, move, middle + (dx, dy), ahead, ahead + turn, lit))
    return out


def lines(frame, move, middle, first, now, lit):
    """Both headings, and the slice between them, on the floor ahead of the rover."""
    if lit < 0.01:
        return frame

    def ends(angle):
        way = np.array([np.cos(angle), np.sin(angle)])
        return [move @ (*(middle + way * r), 1) for r in (145, 145 + 235 * lit)]

    then, new = ends(first), ends(now)
    fixed = lambda points: np.round(np.array(points) * 16).astype(np.int32)
    ink = frame.copy()
    cv2.fillPoly(ink, [fixed([then[0], then[1], new[1], new[0]])], AMBER, cv2.LINE_AA, 4)
    frame = cv2.addWeighted(ink, 0.45 * lit, frame, 1 - 0.45 * lit, 0)
    ink = frame.copy()
    for pair, color in ((then, AMBER), (new, (255, 255, 255))):
        cv2.line(ink, *(tuple(int(v) for v in p) for p in fixed(pair)), color, 4, cv2.LINE_AA, 4)
    return cv2.addWeighted(ink, 0.95 * lit, frame, 1 - 0.95 * lit, 0)


def make(name, folder):
    clip = CLIPS[name]
    source = next(p for p in sorted(folder.iterdir()) if p.name.endswith(clip["source"]))
    frames, cuts = read(source, clip["spans"])
    h, w = frames[0].shape[:2]
    left, top, wide = (v * w for v in clip["crop"])
    tall = wide * SIZE[1] / SIZE[0]
    corners = np.float64([(left, top), (left + wide, top), (left + wide, top + tall), (left, top + tall)])
    views = smooth_views(camera_path(frames, cuts), corners, clip["smooth"])

    full = np.float32([(0, 0), (SIZE[0], 0), SIZE, (0, SIZE[1])])
    empty = 0
    drawn = []
    for frame, view in zip(frames, views):
        warp = cv2.getPerspectiveTransform(view.astype(np.float32), full)
        inside = cv2.warpPerspective(np.full((h, w), 255, np.uint8), warp, SIZE)
        empty = max(empty, 1 - inside.mean() / 255)
        drawn.append(cv2.warpPerspective(frame, warp, SIZE, flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE))

    parts = [drawn[a:b] for a, b in zip([0, *cuts], [*cuts, len(drawn)])]
    film = parts[0]
    for part in parts[1:]:
        for k in range(FADE):
            mix = (k + 1) / (FADE + 1)
            film[k - FADE] = cv2.addWeighted(film[k - FADE], 1 - mix, part[k], mix, 0)
        film += part[FADE:]
    if "slow" in clip:
        shots = slow_down(film, *clip["slow"], clip["zoom"])
        film = [lines(grade(frame), *rest) for frame, *rest in shots]
    else:
        film = [grade(f) for f in film]

    command = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{SIZE[0]}x{SIZE[1]}", "-r", str(FPS), "-i", "-"]
    command += ["-vf", "hqdn3d=3:3:9:9,unsharp=5:5:0.3", "-c:v", "libx264", "-preset", "slow", "-crf", "31", "-pix_fmt", "yuv420p"]
    command += ["-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-movflags", "+faststart", str(OUT / f"{name}.mp4")]
    subprocess.run(command, input=b"".join(f.tobytes() for f in film), check=True)
    poster = film[round(clip["poster"] * FPS)]
    Image.fromarray(cv2.cvtColor(poster, cv2.COLOR_BGR2RGB)).save(OUT / f"{name}.webp", quality=80, method=6)
    size = (OUT / f"{name}.mp4").stat().st_size / 1000
    print(f"{name}: {len(film) / FPS:.1f} s, {size:.0f} kB, at most {empty:.1%} of a frame had to be filled in")


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("folder", type=Path)
    args.add_argument("names", nargs="*", help=f"any of: {', '.join(CLIPS)}")
    args = args.parse_args()
    for name in args.names or CLIPS:
        make(name, args.folder)
