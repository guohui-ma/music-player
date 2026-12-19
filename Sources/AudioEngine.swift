import Foundation
import AVFoundation

protocol AudioEngineDelegate: AnyObject {
    func audioEngineDidUpdateTime(currentTime: Double, duration: Double)
    func audioEngineDidChangeState(isPlaying: Bool)
    func audioEngineDidFinishTrack()
    func audioEngineDidError(_ message: String)
}

final class AudioEngine {
    weak var delegate: AudioEngineDelegate?

    private var player: AVPlayer?
    private var timeObserver: Any?
    private var endObserver: NSObjectProtocol?
    private var currentTrackId: String?
    private var currentDuration: Double = 0
    private var volume: Float = 0.85

    var isPlaying: Bool {
        guard let player = player else { return false }
        return player.rate > 0 && player.error == nil
    }

    func play(path: String, trackId: String, knownDuration: Double) {
        stopTimeObserver()

        let url = URL(fileURLWithPath: path)
        guard FileManager.default.fileExists(atPath: url.path) else {
            delegate?.audioEngineDidError("File not found: \(url.lastPathComponent)")
            return
        }

        let item = AVPlayerItem(url: url)
        if player == nil {
            player = AVPlayer(playerItem: item)
        } else {
            player?.replaceCurrentItem(with: item)
        }
        player?.volume = volume
        currentTrackId = trackId
        currentDuration = knownDuration

        if let endObserver = endObserver {
            NotificationCenter.default.removeObserver(endObserver)
        }
        endObserver = NotificationCenter.default.addObserver(
            forName: .AVPlayerItemDidPlayToEndTime,
            object: item,
            queue: .main
        ) { [weak self] _ in
            self?.delegate?.audioEngineDidFinishTrack()
        }

        let interval = CMTime(seconds: 0.05, preferredTimescale: CMTimeScale(NSEC_PER_SEC))
        timeObserver = player?.addPeriodicTimeObserver(forInterval: interval, queue: .main) { [weak self] time in
            guard let self = self, let item = self.player?.currentItem else { return }
            let cur = CMTimeGetSeconds(time)
            let itemDur = CMTimeGetSeconds(item.duration)
            let dur = (itemDur.isFinite && itemDur > 0) ? itemDur : self.currentDuration
            if cur.isFinite {
                self.delegate?.audioEngineDidUpdateTime(currentTime: cur, duration: dur)
            }
        }

        player?.play()
        delegate?.audioEngineDidChangeState(isPlaying: true)
    }

    func togglePlayPause() {
        guard let player = player else { return }
        if player.rate > 0 {
            player.pause()
            delegate?.audioEngineDidChangeState(isPlaying: false)
        } else {
            player.play()
            delegate?.audioEngineDidChangeState(isPlaying: true)
        }
    }

    func pause() {
        player?.pause()
        delegate?.audioEngineDidChangeState(isPlaying: false)
    }

    func resume() {
        guard let player = player, player.currentItem != nil else { return }
        player.play()
        delegate?.audioEngineDidChangeState(isPlaying: true)
    }

    func seek(to seconds: Double) {
        guard let player = player else { return }
        let target = CMTime(seconds: max(0, seconds), preferredTimescale: CMTimeScale(NSEC_PER_SEC))
        player.seek(to: target, toleranceBefore: .zero, toleranceAfter: .zero)
    }

    func setVolume(_ value: Float) {
        volume = min(1.0, max(0.0, value))
        player?.volume = volume
    }

    private func stopTimeObserver() {
        if let obs = timeObserver, let player = player {
            player.removeTimeObserver(obs)
            timeObserver = nil
        }
    }

    deinit {
        stopTimeObserver()
        if let endObserver = endObserver {
            NotificationCenter.default.removeObserver(endObserver)
        }
    }
}
