import { parseISO, endOfMonth, eachDayOfInterval, format, getDay } from "date-fns";
import type { Process } from "./types/types";

export function getMonthDays(month: string) : string[] {
 
    const start = parseISO(`${month}-01`);
    const end = endOfMonth(start);
    const dates = eachDayOfInterval({start, end});

    return dates.map((d) => format(d,"yyyy-MM-dd"));

}


export function getDayOfWeek(date:string):number{
    const parsed = parseISO(date);
    const day = getDay(parsed);
    return day

}


export function getWeeks(days: string[]):string[][]{
    const weeks : string[][] = [];
    let current: string[] = [];

    for(const day of days){
        if(getDayOfWeek(day) === 1 && current.length > 0){
            weeks.push(current);
            current =[];
        }
        current.push(day);
    }

    if(current.length > 0) weeks.push(current);
    return weeks;
}

export function isProcessOpen(process:Process, date:string, holidays:Set<string>): boolean{
    const isHoliday = holidays.has(date);
    const isSunday = getDayOfWeek(date) === 0;

    switch (process.calendar_rule){
        case "ALL_DAYS": return  true;
        case "NO_HOLIDAYS":return !isHoliday;
         case "NO_SUNDAYS_HOLIDAYS":return!isHoliday && !isSunday ;
    }

}