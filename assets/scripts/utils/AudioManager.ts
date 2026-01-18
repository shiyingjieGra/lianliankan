/**
 * 音频管理器
 */
export class AudioManager {
    private static _instance: AudioManager | null = null;
    private _soundEnabled: boolean = true;
    private _musicEnabled: boolean = true;

    private constructor() {}

    public static getInstance(): AudioManager {
        if (!AudioManager._instance) {
            AudioManager._instance = new AudioManager();
        }
        return AudioManager._instance;
    }

    /**
     * 播放音效
     */
    public playSound(soundName: string): void {
        if (!this._soundEnabled) return;

        // 在 Cocos Creator 中实际使用：
        // const clip = resources.get<AudioClip>(soundName, AudioClip);
        // if (clip) {
        //     audioEngine.play(clip, false, 1);
        // }
        console.log('播放音效:', soundName);
    }

    /**
     * 播放背景音乐
     */
    public playMusic(musicName: string): void {
        if (!this._musicEnabled) return;

        // 在 Cocos Creator 中实际使用：
        // const clip = resources.get<AudioClip>(musicName, AudioClip);
        // if (clip) {
        //     audioEngine.playMusic(clip, true);
        // }
        console.log('播放背景音乐:', musicName);
    }

    /**
     * 停止背景音乐
     */
    public stopMusic(): void {
        // audioEngine.stopMusic();
        console.log('停止背景音乐');
    }

    /**
     * 设置音效开关
     */
    public setSoundEnabled(enabled: boolean): void {
        this._soundEnabled = enabled;
    }

    /**
     * 设置音乐开关
     */
    public setMusicEnabled(enabled: boolean): void {
        this._musicEnabled = enabled;
        if (!enabled) {
            this.stopMusic();
        }
    }

    /**
     * 获取音效状态
     */
    public isSoundEnabled(): boolean {
        return this._soundEnabled;
    }

    /**
     * 获取音乐状态
     */
    public isMusicEnabled(): boolean {
        return this._musicEnabled;
    }

    // ========== 预定义音效 ==========

    /** 点击图标音效 */
    public playClickSound(): void {
        this.playSound('audio/click');
    }

    /** 取消选中音效 */
    public playCancelSound(): void {
        this.playSound('audio/cancel');
    }

    /** 消除成功音效 */
    public playMatchSound(): void {
        this.playSound('audio/match');
    }

    /** 消除失败音效 */
    public playFailSound(): void {
        this.playSound('audio/fail');
    }

    /** 通关音效 */
    public playWinSound(): void {
        this.playSound('audio/win');
    }

    /** 失败音效 */
    public playLoseSound(): void {
        this.playSound('audio/lose');
    }

    /** 按钮点击音效 */
    public playButtonSound(): void {
        this.playSound('audio/button');
    }
}
