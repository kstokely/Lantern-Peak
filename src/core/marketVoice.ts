// Jim mode: the narrator speaks at most one Nut-Market line per opening of the market (the HUD's Market
// button, the map's Nut-Market button, or a visit to Marlow's trading post). Switching pages, trading,
// or hopping between the shop's Nut-Market tab and the exchange pages stays quiet after that.
export const marketVoice = {
  spoken: false,
  /** A fresh opening of the market: the next line may play. */
  open() {
    this.spoken = false;
  },
  /** True exactly once per opening; the caller plays its line only when this says yes. */
  take(): boolean {
    if (this.spoken) return false;
    this.spoken = true;
    return true;
  },
};
