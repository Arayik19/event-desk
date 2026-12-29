import type {Price} from '@event-desk/shared';

import {formatDate} from '@/utils/format-date';
import {formatEuros} from '@/utils/format-euros';

type PriceTableProps = {price: Price};

export function PriceTable({price}: PriceTableProps) {
  const {lines, endDate, startDate, totalCents} = price;
  const isOneDay = startDate === endDate;

  return (
    <table className="mt-6 w-full text-left">
      <caption className="mb-2 text-left font-semibold">
        Price for {formatDate(startDate)}
        {isOneDay ? '' : ` to ${formatDate(endDate)}`}
      </caption>

      <tbody>
        {lines.map(({label, detail, amountCents}, index) => (
          <tr key={index} className="border-t border-rule align-top">
            <th scope="row" className="py-2 pr-4 font-normal">
              {label}

              <span className="block text-sm text-soft">{detail}</span>
            </th>

            <td className="py-2 text-right tabular-nums">{formatEuros(amountCents)}</td>
          </tr>
        ))}
      </tbody>

      <tfoot>
        <tr className="border-t-2 border-ink font-semibold">
          <th scope="row" className="py-2 pr-4">
            Total
          </th>

          <td className="py-2 text-right tabular-nums">{formatEuros(totalCents)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
