// The ParentsEase wordmark, set in Unbounded as in the brand deck.
export default function Wordmark({ size = 20, tone = "ink" }: { size?: number; tone?: "ink" | "light" }) {
  return (
    <span className={"wordmark " + tone} style={{ fontSize: size }}>
      Parents<span>ease</span>
    </span>
  );
}
