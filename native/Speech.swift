import Foundation
import Speech
import AVFoundation

let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
let engine = AVAudioEngine()
let request = SFSpeechAudioBufferRecognitionRequest()
var task: SFSpeechRecognitionTask?
var transcript = ""
var lastWord = Date()
var started = false
var level: Float = 0
let args = CommandLine.arguments
func state() -> [String:Any] {
    return ["onDevice":recognizer?.supportsOnDeviceRecognition == true,
            "available":recognizer?.isAvailable == true,
            "speech":SFSpeechRecognizer.authorizationStatus().rawValue,
            "mic":AVCaptureDevice.authorizationStatus(for: .audio).rawValue]
}
func data(_ obj:[String:Any]) -> Data { try! JSONSerialization.data(withJSONObject: obj) }
if args.count == 2 && args[1] == "--probe" {
    FileHandle.standardOutput.write(data(state()))
    exit(0)
}
// Optional offline recovery check. No microphone or permission request.
if args.count == 3 && args[1] == "--check-speech" {
    func finishCheck(_ status: String, _ text: String = "") -> Never {
        FileHandle.standardOutput.write(data(["status":status,"text":text]))
        exit(status == "recognized" ? 0 : 1)
    }
    guard SFSpeechRecognizer.authorizationStatus() == .authorized else { finishCheck("authorization required") }
    guard let r = recognizer, r.supportsOnDeviceRecognition && r.isAvailable else { finishCheck("unavailable") }
    let sample = SFSpeechURLRecognitionRequest(url:URL(fileURLWithPath:args[2]))
    sample.requiresOnDeviceRecognition = true
    sample.shouldReportPartialResults = false
    sample.taskHint = .dictation
    task = r.recognitionTask(with:sample) { result, error in
        if let result = result, result.isFinal { finishCheck("recognized",result.bestTranscription.formattedString) }
        if let error = error { finishCheck(error.localizedDescription) }
    }
    DispatchQueue.main.asyncAfter(deadline:.now()+25) { finishCheck("timed out") }
    RunLoop.main.run()
    exit(1)
}
if args.count == 2 && args[1] == "--authorize" {
    SFSpeechRecognizer.requestAuthorization { auth in
        guard auth == .authorized else { exit(1) }
        AVCaptureDevice.requestAccess(for: .audio) { approved in exit(approved ? 0 : 1) }
    }
    RunLoop.main.run()
}
guard args.count == 2, UUID(uuidString: args[1]) != nil else { exit(2) }
let dir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/VoiceForge Standalone/speech")
let file = dir.appendingPathComponent(args[1])
func send(_ status:String, _ error:String = "") {
    var item = state()
    item["status"] = status
    item["text"] = transcript
    item["level"] = level
    item["error"] = error
    do { try data(item).write(to:file, options:.atomic) } catch { exit(3) }
}
func end(_ status:String, _ message:String = "") -> Never {
    if started { engine.stop(); engine.inputNode.removeTap(onBus:0) }
    request.endAudio()
    task?.cancel()
    level = 0
    send(status,message)
    exit(0)
}
func listen() {
    guard let r = recognizer, r.supportsOnDeviceRecognition && r.isAvailable else {
        end("failed","English (US) on-device recognition is unavailable. Check your installed speech languages.")
    }
    request.requiresOnDeviceRecognition = true
    request.shouldReportPartialResults = true
    request.taskHint = .dictation
    let node = engine.inputNode
    let format = node.outputFormat(forBus:0)
    guard format.channelCount > 0 && format.sampleRate > 0 else { end("failed","No active microphone input.") }
    node.installTap(onBus:0,bufferSize:1024,format:format) { buffer,_ in
        request.append(buffer)
        if let channel = buffer.floatChannelData?[0], buffer.frameLength > 0 {
            var energy:Float = 0
            for i in 0..<Int(buffer.frameLength) { energy += channel[i]*channel[i] }
            let rms = sqrt(energy/Float(buffer.frameLength))
            DispatchQueue.main.async { level = min(1,rms * 10) }
        }
    }
    engine.prepare()
    do { try engine.start() } catch { end("failed",error.localizedDescription) }
    started = true
    lastWord = Date()
    task = r.recognitionTask(with:request) { result, error in
        DispatchQueue.main.async {
            if let result = result {
                let text = result.bestTranscription.formattedString
                if text != transcript {lastWord = Date(); transcript = text}
                if result.isFinal { end("final") }
            }
            if let error = error { end("failed",error.localizedDescription) }
        }
    }
}
send("permission")
guard recognizer?.supportsOnDeviceRecognition == true else { end("failed","On-device speech unsupported.") }
SFSpeechRecognizer.requestAuthorization { auth in
    guard auth == .authorized else { end("failed","Allow VoiceForge Speech under Privacy & Security → Speech Recognition.") }
    AVCaptureDevice.requestAccess(for: .audio) { allowed in
        guard allowed else { end("failed","Allow VoiceForge Speech under Privacy & Security → Microphone.") }
        DispatchQueue.main.async { listen() }
    }
}
let begin = Date()
Timer.scheduledTimer(withTimeInterval:0.09,repeats:true) { _ in
    if !FileManager.default.fileExists(atPath:file.path+".live") { end("stopped") }
    if Date().timeIntervalSince(begin)>65 { end("stopped") }
    if started {
        let idle = Date().timeIntervalSince(lastWord)
        if !transcript.isEmpty && idle>1.45 {end("final")}
        if transcript.isEmpty && idle>16 {end("stopped")}
        send("listening")
    }
}
RunLoop.main.run()
