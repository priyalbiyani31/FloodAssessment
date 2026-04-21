using FloodDamageAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace FloodDamageAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }
        public DbSet<Farm> Farms => Set<Farm>();
    }
}