/**
 * 微信小游戏平台接口封装
 */
export class WxPlatform {
    private static _instance: WxPlatform | null = null;

    private constructor() {}

    public static getInstance(): WxPlatform {
        if (!WxPlatform._instance) {
            WxPlatform._instance = new WxPlatform();
        }
        return WxPlatform._instance;
    }

    /**
     * 检查是否在微信小游戏环境
     */
    public isWxGame(): boolean {
        return typeof wx !== 'undefined';
    }

    /**
     * 微信登录
     */
    public login(): Promise<{ code: string }> {
        return new Promise((resolve, reject) => {
            if (!this.isWxGame()) {
                reject(new Error('非微信环境'));
                return;
            }

            wx.login({
                success: (res: { code: string }) => {
                    resolve(res);
                },
                fail: (err: Error) => {
                    reject(err);
                },
            });
        });
    }

    /**
     * 获取用户信息
     */
    public getUserInfo(): Promise<WxUserInfo> {
        return new Promise((resolve, reject) => {
            if (!this.isWxGame()) {
                reject(new Error('非微信环境'));
                return;
            }

            wx.getUserInfo({
                success: (res: { userInfo: WxUserInfo }) => {
                    resolve(res.userInfo);
                },
                fail: (err: Error) => {
                    reject(err);
                },
            });
        });
    }

    /**
     * 分享到聊天
     */
    public shareAppMessage(title: string, imageUrl?: string): void {
        if (!this.isWxGame()) {
            console.log('模拟分享:', title);
            return;
        }

        wx.shareAppMessage({
            title,
            imageUrl,
        });
    }

    /**
     * 显示激励视频广告
     */
    public showRewardedAd(adUnitId: string): Promise<boolean> {
        return new Promise((resolve, reject) => {
            if (!this.isWxGame()) {
                // 非微信环境，模拟成功
                console.log('模拟观看广告');
                setTimeout(() => resolve(true), 1000);
                return;
            }

            const rewardedAd = wx.createRewardedVideoAd({ adUnitId });

            rewardedAd.onClose((res: { isEnded: boolean }) => {
                if (res && res.isEnded) {
                    resolve(true);
                } else {
                    resolve(false);
                }
            });

            rewardedAd.onError((err: Error) => {
                reject(err);
            });

            rewardedAd.show().catch(() => {
                // 广告加载失败，尝试重新加载
                rewardedAd.load().then(() => rewardedAd.show());
            });
        });
    }

    /**
     * 显示 Banner 广告
     */
    public showBannerAd(adUnitId: string): void {
        if (!this.isWxGame()) {
            console.log('模拟显示 Banner 广告');
            return;
        }

        const systemInfo = wx.getSystemInfoSync();
        const bannerAd = wx.createBannerAd({
            adUnitId,
            style: {
                left: 0,
                top: systemInfo.windowHeight - 100,
                width: systemInfo.windowWidth,
            },
        });

        bannerAd.show();
    }

    /**
     * 获取好友排行榜数据
     */
    public getFriendRanking(): void {
        if (!this.isWxGame()) {
            console.log('模拟获取好友排行榜');
            return;
        }

        // 发送消息给开放数据域
        wx.postMessage({
            type: 'getFriendRanking',
        });
    }

    /**
     * 上报分数到排行榜
     */
    public reportScore(score: number): void {
        if (!this.isWxGame()) {
            console.log('模拟上报分数:', score);
            return;
        }

        wx.setUserCloudStorage({
            KVDataList: [
                { key: 'score', value: String(score) },
            ],
            success: () => {
                console.log('分数上报成功');
            },
            fail: (err: Error) => {
                console.error('分数上报失败:', err);
            },
        });
    }

    /**
     * 震动反馈
     */
    public vibrate(type: 'short' | 'long' = 'short'): void {
        if (!this.isWxGame()) {
            return;
        }

        if (type === 'short') {
            wx.vibrateShort({ type: 'medium' });
        } else {
            wx.vibrateLong();
        }
    }

    /**
     * 显示 Toast 提示
     */
    public showToast(title: string, icon: 'success' | 'error' | 'none' = 'none'): void {
        if (!this.isWxGame()) {
            console.log('Toast:', title);
            return;
        }

        wx.showToast({ title, icon });
    }

    /**
     * 显示模态对话框
     */
    public showModal(title: string, content: string): Promise<boolean> {
        return new Promise((resolve) => {
            if (!this.isWxGame()) {
                console.log('Modal:', title, content);
                resolve(true);
                return;
            }

            wx.showModal({
                title,
                content,
                success: (res: { confirm: boolean }) => {
                    resolve(res.confirm);
                },
            });
        });
    }
}

// ========== 微信小游戏类型定义 ==========

interface WxUserInfo {
    nickName: string;
    avatarUrl: string;
    gender: number;
    country: string;
    province: string;
    city: string;
}

declare const wx: {
    login: (options: { success: (res: { code: string }) => void; fail: (err: Error) => void }) => void;
    getUserInfo: (options: { success: (res: { userInfo: WxUserInfo }) => void; fail: (err: Error) => void }) => void;
    shareAppMessage: (options: { title: string; imageUrl?: string }) => void;
    createRewardedVideoAd: (options: { adUnitId: string }) => {
        show: () => Promise<void>;
        load: () => Promise<void>;
        onClose: (callback: (res: { isEnded: boolean }) => void) => void;
        onError: (callback: (err: Error) => void) => void;
    };
    createBannerAd: (options: { adUnitId: string; style: { left: number; top: number; width: number } }) => {
        show: () => void;
    };
    getSystemInfoSync: () => { windowWidth: number; windowHeight: number };
    postMessage: (data: { type: string; [key: string]: unknown }) => void;
    setUserCloudStorage: (options: {
        KVDataList: Array<{ key: string; value: string }>;
        success: () => void;
        fail: (err: Error) => void;
    }) => void;
    vibrateShort: (options: { type: string }) => void;
    vibrateLong: () => void;
    showToast: (options: { title: string; icon: string }) => void;
    showModal: (options: { title: string; content: string; success: (res: { confirm: boolean }) => void }) => void;
    getStorageSync: (key: string) => string;
    setStorageSync: (key: string, data: string) => void;
};
