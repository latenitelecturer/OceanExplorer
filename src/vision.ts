export interface PoseControls {
  steer: number;
  lift: number;
  scan: boolean;
}

export interface VisionCallbacks {
  onPose: (controls: PoseControls) => void;
  onObjects: (labels: string[]) => void;
  onStatus: (message: string) => void;
}

export class VisionController {
  private stream: MediaStream | null = null;
  private running = false;
  private frame = 0;

  constructor(
    private video: HTMLVideoElement,
    private overlay: HTMLCanvasElement,
    private callbacks: VisionCallbacks,
  ) {}

  async start(): Promise<void> {
    if (this.running) return;
    this.callbacks.onStatus('Requesting camera access');
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.running = true;
    this.callbacks.onStatus('Loading MoveNet and object detection');

    const [tf, poseDetection, cocoSsd] = await Promise.all([
      import('@tensorflow/tfjs-core'),
      import('@tensorflow-models/pose-detection'),
      import('@tensorflow-models/coco-ssd'),
      import('@tensorflow/tfjs-backend-webgl'),
    ]);
    await tf.setBackend('webgl');
    await tf.ready();

    const [poseModel, objectModel] = await Promise.all([
      poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
        enableSmoothing: true,
      }),
      cocoSsd.load({ base: 'lite_mobilenet_v2' }),
    ]);
    this.callbacks.onStatus('Body control online');

    const loop = async () => {
      if (!this.running) {
        poseModel.dispose();
        objectModel.dispose();
        return;
      }
      if (this.video.readyState >= 2) {
        const poses = await poseModel.estimatePoses(this.video, { flipHorizontal: true });
        const keypoints = poses[0]?.keypoints ?? [];
        const leftShoulder = keypoints.find((point) => point.name === 'left_shoulder');
        const rightShoulder = keypoints.find((point) => point.name === 'right_shoulder');
        const leftWrist = keypoints.find((point) => point.name === 'left_wrist');
        const rightWrist = keypoints.find((point) => point.name === 'right_wrist');
        if (leftShoulder && rightShoulder && leftWrist && rightWrist) {
          const shoulderMid = (leftShoulder.x + rightShoulder.x) / 2;
          const steer = Math.max(-1, Math.min(1, (shoulderMid / this.video.videoWidth - 0.5) * 3.2));
          const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
          const wristY = (leftWrist.y + rightWrist.y) / 2;
          const lift = Math.max(-1, Math.min(1, (shoulderY - wristY) / 130));
          const scan = Math.hypot(leftWrist.x - rightWrist.x, leftWrist.y - rightWrist.y) < 80;
          this.callbacks.onPose({ steer, lift, scan });
        }
        this.drawPose(keypoints);

        if (this.frame++ % 25 === 0) {
          const objects = await objectModel.detect(this.video, 5, 0.48);
          this.callbacks.onObjects(objects.map((object) => `${object.class} ${Math.round(object.score * 100)}%`));
        }
      }
      requestAnimationFrame(loop);
    };
    void loop();
  }

  stop(): void {
    this.running = false;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.callbacks.onStatus('Keyboard control active');
  }

  private drawPose(keypoints: Array<{ x: number; y: number; score?: number | null }>): void {
    const context = this.overlay.getContext('2d');
    if (!context) return;
    this.overlay.width = this.video.videoWidth;
    this.overlay.height = this.video.videoHeight;
    context.clearRect(0, 0, this.overlay.width, this.overlay.height);
    context.fillStyle = '#8bf5d2';
    for (const point of keypoints) {
      if ((point.score ?? 0) < 0.35) continue;
      context.beginPath();
      context.arc(this.overlay.width - point.x, point.y, 5, 0, Math.PI * 2);
      context.fill();
    }
  }
}
