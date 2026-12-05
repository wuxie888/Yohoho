//! ISAAC64（Bob Jenkins 的伪随机数发生器，公有领域）：微信视频号的视频文件开头 128KB 用它生成的字节做了异或（第 9 批，channels.rs）。
//!
//! 照算法自己写的，没有抄 sdown、ltaoo 的代码。和视频号网页用的 `WxIsaac64` 一致的几点（work/channels/RESEARCH.md 第 5 节）：
//! - 种子：`decodeKey`（十进制的 uint64）放在 randrsl[0]，其余是 0，标准的 randinit(flag=1)，mix 的初值是黄金分割 0x9e3779b97f4a7c13；
//! - 取数和标准的 `rand()` 一样从 randrsl[255] 往 [0] 倒着取，取完 256 个再生成一轮；
//! - 每个数按大端拆成 8 个字节。
//!
//! 核对：res-downloader（Apache-2.0）的 decrypt.js 在同一个种子下生成的 131072 字节，开头和结尾都一样（见测试里存的数据，
//! 生成方法在 work/sdown-ideas/tools/b9/keystream.mjs）。种子 0 的第一个数 0x9D39247E33776D41 也是 ISAAC64 公认的第一个输出。

const SIZE: usize = 256;

pub struct Isaac64 {
    rsl: [u64; SIZE],
    mem: [u64; SIZE],
    a: u64,
    b: u64,
    c: u64,
    cnt: usize,
}

#[inline]
fn ind(mem: &[u64; SIZE], x: u64) -> u64 {
    mem[((x >> 3) as usize) & (SIZE - 1)]
}

#[allow(clippy::too_many_arguments)]
#[inline]
fn mix(a: &mut u64, b: &mut u64, c: &mut u64, d: &mut u64, e: &mut u64, f: &mut u64, g: &mut u64, h: &mut u64) {
    *a = a.wrapping_sub(*e);
    *f ^= *h >> 9;
    *h = h.wrapping_add(*a);
    *b = b.wrapping_sub(*f);
    *g ^= *a << 9;
    *a = a.wrapping_add(*b);
    *c = c.wrapping_sub(*g);
    *h ^= *b >> 23;
    *b = b.wrapping_add(*c);
    *d = d.wrapping_sub(*h);
    *a ^= *c << 15;
    *c = c.wrapping_add(*d);
    *e = e.wrapping_sub(*a);
    *b ^= *d >> 14;
    *d = d.wrapping_add(*e);
    *f = f.wrapping_sub(*b);
    *c ^= *e << 20;
    *e = e.wrapping_add(*f);
    *g = g.wrapping_sub(*c);
    *d ^= *f >> 17;
    *f = f.wrapping_add(*g);
    *h = h.wrapping_sub(*d);
    *e ^= *g << 14;
    *g = g.wrapping_add(*h);
}

impl Isaac64 {
    /// 种子放在 randrsl[0]，其余是 0（视频号的 decodeKey）
    pub fn new(seed: u64) -> Isaac64 {
        let mut s = Isaac64 { rsl: [0; SIZE], mem: [0; SIZE], a: 0, b: 0, c: 0, cnt: 0 };
        s.rsl[0] = seed;
        s.init();
        s
    }

    fn init(&mut self) {
        let g = 0x9e37_79b9_7f4a_7c13u64;
        let (mut a, mut b, mut c, mut d, mut e, mut f, mut gg, mut h) = (g, g, g, g, g, g, g, g);
        for _ in 0..4 {
            mix(&mut a, &mut b, &mut c, &mut d, &mut e, &mut f, &mut gg, &mut h);
        }
        for pass in 0..2 {
            for i in (0..SIZE).step_by(8) {
                let src = if pass == 0 { &self.rsl } else { &self.mem };
                a = a.wrapping_add(src[i]);
                b = b.wrapping_add(src[i + 1]);
                c = c.wrapping_add(src[i + 2]);
                d = d.wrapping_add(src[i + 3]);
                e = e.wrapping_add(src[i + 4]);
                f = f.wrapping_add(src[i + 5]);
                gg = gg.wrapping_add(src[i + 6]);
                h = h.wrapping_add(src[i + 7]);
                mix(&mut a, &mut b, &mut c, &mut d, &mut e, &mut f, &mut gg, &mut h);
                self.mem[i..i + 8].copy_from_slice(&[a, b, c, d, e, f, gg, h]);
            }
        }
        self.generate();
        self.cnt = SIZE;
    }

    /// 生成下一轮 256 个数（isaac64()）
    fn generate(&mut self) {
        self.c = self.c.wrapping_add(1);
        let mut a = self.a;
        let mut b = self.b.wrapping_add(self.c);
        let half = SIZE / 2;
        for i in 0..SIZE {
            let x = self.mem[i];
            let m2 = self.mem[(i + half) % SIZE];
            a = match i % 4 {
                0 => !(a ^ (a << 21)),
                1 => a ^ (a >> 5),
                2 => a ^ (a << 12),
                _ => a ^ (a >> 33),
            }
            .wrapping_add(m2);
            let y = ind(&self.mem, x).wrapping_add(a).wrapping_add(b);
            self.mem[i] = y;
            b = ind(&self.mem, y >> 8).wrapping_add(x);
            self.rsl[i] = b;
        }
        self.a = a;
        self.b = b;
    }

    /// 下一个数：从 randrsl[255] 往 [0] 倒着取
    pub fn next_u64(&mut self) -> u64 {
        if self.cnt == 0 {
            self.generate();
            self.cnt = SIZE;
        }
        self.cnt -= 1;
        self.rsl[self.cnt]
    }

    /// 和数据逐字节异或（每个数按大端拆成 8 个字节）。从头开始，接着调会接着往下用
    pub fn xor(&mut self, data: &mut [u8]) {
        for chunk in data.chunks_mut(8) {
            let k = self.next_u64().to_be_bytes();
            for (d, k) in chunk.iter_mut().zip(k) {
                *d ^= k;
            }
        }
    }
}

/// 视频号加密的长度：只有文件开头这么多字节
pub const ENC_LEN: usize = 131072;

/// 解开视频号文件开头的加密：前 ENC_LEN 字节（不够就是全部）和种子生成的字节异或
pub fn decrypt_prefix(data: &mut [u8], seed: u64) {
    let n = data.len().min(ENC_LEN);
    Isaac64::new(seed).xor(&mut data[..n]);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hex(b: &[u8]) -> String {
        b.iter().map(|x| format!("{x:02x}")).collect()
    }

    /// 和 res-downloader 的 decrypt.js（Apache-2.0，视频号网页的 WxIsaac64）在同一个种子下生成的 131072 字节对照：
    /// 开头 64 字节、结尾 32 字节、整段的 SHA-256（work/sdown-ideas/tools/b9/keystream.mjs 打出来的）
    #[test]
    fn matches_reference_keystream() {
        use sha2::{Digest, Sha256};
        let cases = [
            (
                "0",
                "9d39247e33776d412af7398005aaa5c744db0150246235479c15f73e62a76ae275834465489c0c893290ac3a203001bf0fbbad1f61042279e83a908ff2fb60ca",
                "7e1fc79381dbbb225739e0aed89476a6722fcb1f26624c46d083427dd77ad6ef",
                "e1662af3b7e59867c919ad19055fc8cecea2b154d37e1459b2f96d1da14cef1f",
            ),
            (
                "1",
                "e19ed5d2ca98af2da7a18d07cab39b52a0ab0232d180af1472b36dcf1af5e46feec16938b4f998bf9670cac455266b7798fbb5a446e47c37d55717c8e4901d40",
                "c9e9feef9c49672aa4534230ae6dea83d358cd921e05028fcc20fdccf5cfab1c",
                "39d98f5b25cc52f0996f7ef9e1022156cb029901be6a11ebbdd7469c6ffd5839",
            ),
            (
                "12345678901234567890",
                "8e1f4d02e4e6dc4f1db39f5849c4c715ed1c75018f9e80b3db5c9d923b749308134425796a734c495220e17b7cecc232c13142b087178bf8c5baa3ed920aea6f",
                "d355f59847fb1dc35ec783c95ddf185e6ca6ba7d24c5eb62e7db7b9fbd57fee9",
                "69dc37a43d5255e1cb8dac1e2d7c88ade1dd5a91c60e824f5c966cf05d23ee3a",
            ),
        ];
        for (seed, head, tail, sha) in cases {
            let mut ks = vec![0u8; ENC_LEN];
            Isaac64::new(seed.parse().unwrap()).xor(&mut ks);
            assert_eq!(hex(&ks[..64]), head, "种子 {seed} 的开头");
            assert_eq!(hex(&ks[ENC_LEN - 32..]), tail, "种子 {seed} 的结尾");
            assert_eq!(hex(&Sha256::digest(&ks)), sha, "种子 {seed} 的整段");
        }
    }

    /// 解两次等于没解；只动开头 ENC_LEN 字节
    #[test]
    fn decrypt_is_its_own_inverse() {
        let orig: Vec<u8> = (0..ENC_LEN + 100).map(|i| (i * 7 % 251) as u8).collect();
        let mut d = orig.clone();
        decrypt_prefix(&mut d, 42);
        assert_ne!(d[..ENC_LEN], orig[..ENC_LEN]);
        assert_eq!(d[ENC_LEN..], orig[ENC_LEN..]);
        decrypt_prefix(&mut d, 42);
        assert_eq!(d, orig);
        // 不到 128KB 的也行
        let mut short = vec![1u8; 10];
        decrypt_prefix(&mut short, 42);
        decrypt_prefix(&mut short, 42);
        assert_eq!(short, vec![1u8; 10]);
    }
}
