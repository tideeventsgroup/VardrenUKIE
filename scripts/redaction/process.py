"""Create an opaque-masked working copy; never modify the input file."""
import json
import os
import sys

os.environ["OPENCV_IO_MAX_IMAGE_PIXELS"] = "20000000"
import cv2  # noqa: E402


def main():
    source, destination, config_path, mode = sys.argv[1:5]
    with open(config_path, encoding="utf-8") as file:
        options = json.load(file)
    detectors = []
    if options["faces"]:
        for model in ("haarcascade_frontalface_default.xml", "haarcascade_profileface.xml"):
            detector = cv2.CascadeClassifier(cv2.data.haarcascades + model)
            if detector.empty():
                raise RuntimeError("The face detection model is unavailable.")
            detectors.append(detector)
    if options["plates"]:
        detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_russian_plate_number.xml")
        if detector.empty():
            raise RuntimeError("The plate detection model is unavailable.")
        detectors.append(detector)
    masks_applied = 0

    def process(frame):
        nonlocal masks_applied
        height, width = frame.shape[:2]
        scale = min(1.0, 800 / max(width, height))
        gray = cv2.cvtColor(cv2.resize(frame, None, fx=scale, fy=scale), cv2.COLOR_BGR2GRAY)
        rectangles = []
        for detector in detectors:
            for x, y, w, h in detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(20, 20)):
                padding = max(w, h) * 0.2
                rectangles.append(((x - padding) / scale, (y - padding) / scale, (w + padding * 2) / scale, (h + padding * 2) / scale))
        rectangles.extend((box["x"] * width, box["y"] * height, box["width"] * width, box["height"] * height) for box in options["regions"])
        for x, y, w, h in rectangles:
            left, top = max(0, int(x)), max(0, int(y))
            right, bottom = min(width, int(x + w)), min(height, int(y + h))
            if right <= left or bottom <= top:
                continue
            # A single-color block irreversibly removes detail inside each detected region.
            frame[top:bottom, left:right] = cv2.resize(cv2.resize(frame[top:bottom, left:right], (1, 1)), (right - left, bottom - top))
            masks_applied += 1
        return frame

    if mode == "photo":
        image = cv2.imread(source, cv2.IMREAD_COLOR)
        if image is None:
            raise RuntimeError("The original image could not be decoded.")
        if image.shape[0] * image.shape[1] > 20_000_000:
            raise RuntimeError("Choose an image smaller than 20 megapixels.")
        if not cv2.imwrite(destination, process(image)):
            raise RuntimeError("The working copy could not be saved.")
    else:
        capture = cv2.VideoCapture(source)
        writer = None
        frames = 0
        try:
            width, height = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH)), int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
            if width < 1 or height < 1 or width * height > 3840 * 2160:
                raise RuntimeError("The video dimensions are unsupported.")
            writer = cv2.VideoWriter(destination, cv2.VideoWriter_fourcc(*"mp4v"), 25, (width, height))
            if not writer.isOpened():
                raise RuntimeError("The video encoder is unavailable.")
            while True:
                ok, frame = capture.read()
                if not ok:
                    break
                frames += 1
                if frames > 4501:
                    raise RuntimeError("Process no more than three minutes per working copy.")
                writer.write(process(frame))
            if frames == 0:
                raise RuntimeError("The original video could not be decoded.")
        finally:
            capture.release()
            if writer is not None:
                writer.release()
    if masks_applied == 0 and (options["faces"] or options["plates"]) and not options["allowNoDetections"]:
        raise RuntimeError("No identifiers were detected. Add a manual mask and review the result.")
    print(json.dumps({"masksApplied": masks_applied}))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
