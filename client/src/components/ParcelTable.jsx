export default function ParcelTable({ parcels }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Parcel ID</th>
            <th>Zone</th>
            <th>Risk Score</th>
            <th>Status</th>
            <th>Last Updated</th>
          </tr>
        </thead>
        <tbody>
          {parcels.map((parcel) => (
            <tr key={parcel.id}>
              <td>{parcel.id}</td>
              <td>{parcel.zone}</td>
              <td>{parcel.riskScore}</td>
              <td>
                <span className={`badge ${parcel.status}`}>
                  {parcel.status}
                </span>
              </td>
              <td>{new Date(parcel.updatedAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
