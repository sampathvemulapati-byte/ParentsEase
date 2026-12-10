export default function AdminNote() {
  return (
    <div className="wrap" style={{ paddingTop: 16 }}>
      <div className="guide warn small">
        <b>Make the back office yours only.</b> Right now the OT passcode also opens these admin pages. In Vercel, add an <code>ADMIN_PASSCODE</code> (and a <code>SALES_PASSCODE</code> for your sales team), then redeploy. After that, OTs see only audits.
      </div>
    </div>
  );
}
